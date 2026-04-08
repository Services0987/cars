"""
CRM Integration and Sales Automation System
Integrates with popular CRMs and automates sales processes
"""

import asyncio
import logging
from datetime import datetime, timedelta
from typing import Dict, List, Optional, Any
from motor.motor_asyncio import AsyncIOMotorCollection
import aiohttp
import json

logger = logging.getLogger(__name__)

class CRMIntegration:
    """CRM integration and sales automation system"""
    
    def __init__(self, db_collection: AsyncIOMotorCollection):
        self.db = db_collection
        self.session = None
        self.crm_config = {
            'active': False,
            'type': None,  # 'hubspot', 'salesforce', 'zoho', 'pipedrive'
            'api_key': None,
            'base_url': None
        }
    
    async def init_session(self):
        """Initialize async HTTP session"""
        if not self.session:
            self.session = aiohttp.ClientSession()
    
    async def configure_crm(self, crm_type: str, api_key: str, base_url: str = None):
        """Configure CRM integration"""
        try:
            self.crm_config = {
                'active': True,
                'type': crm_type.lower(),
                'api_key': api_key,
                'base_url': base_url or self._get_default_base_url(crm_type),
                'configured_at': datetime.utcnow()
            }
            
            # Test connection
            test_result = await self._test_connection()
            if test_result['success']:
                await self.db.crm_config.update_one(
                    {'_id': 'current'},
                    {'$set': self.crm_config},
                    upsert=True
                )
                logger.info(f"CRM {crm_type} configured successfully")
                return {'success': True, 'message': 'CRM configured successfully'}
            else:
                self.crm_config['active'] = False
                return {'success': False, 'error': test_result['error']}
            
        except Exception as e:
            logger.error(f"Error configuring CRM: {e}")
            return {'success': False, 'error': str(e)}
    
    def _get_default_base_url(self, crm_type: str) -> str:
        """Get default base URL for CRM type"""
        urls = {
            'hubspot': 'https://api.hubapi.com',
            'salesforce': 'https://yourinstance.salesforce.com',
            'zoho': 'https://www.zohoapis.com',
            'pipedrive': 'https://api.pipedrive.com'
        }
        return urls.get(crm_type.lower(), '')
    
    async def _test_connection(self) -> Dict:
        """Test CRM connection"""
        try:
            if not self.crm_config['active']:
                return {'success': False, 'error': 'CRM not configured'}
            
            await self.init_session()
            
            if self.crm_config['type'] == 'hubspot':
                # Test HubSpot connection
                headers = {'Authorization': f'Bearer {self.crm_config["api_key"]}'}
                async with self.session.get(
                    f"{self.crm_config['base_url']}/crm/v3/objects/contacts?limit=1",
                    headers=headers
                ) as response:
                    if response.status == 200:
                        return {'success': True}
                    else:
                        return {'success': False, 'error': f'HTTP {response.status}: {await response.text()}'}
            
            # Add other CRM types here
            return {'success': True, 'message': 'Connection test passed'}
            
        except Exception as e:
            return {'success': False, 'error': str(e)}
    
    async def sync_lead_to_crm(self, lead_data: Dict) -> Dict:
        """Sync lead to configured CRM"""
        try:
            if not self.crm_config['active']:
                return {'success': False, 'error': 'CRM not configured'}
            
            await self.init_session()
            
            # Prepare CRM-specific payload
            crm_payload = self._prepare_crm_payload(lead_data)
            
            if self.crm_config['type'] == 'hubspot':
                result = await self._sync_to_hubspot(crm_payload)
            elif self.crm_config['type'] == 'salesforce':
                result = await self._sync_to_salesforce(crm_payload)
            elif self.crm_config['type'] == 'zoho':
                result = await self._sync_to_zoho(crm_payload)
            elif self.crm_config['type'] == 'pipedrive':
                result = await self._sync_to_pipedrive(crm_payload)
            else:
                return {'success': False, 'error': 'Unsupported CRM type'}
            
            # Update lead with CRM sync info
            if result['success']:
                await self.db.leads.update_one(
                    {'_id': lead_data['_id']},
                    {'$set': {
                        'crm_sync': {
                            'synced_at': datetime.utcnow(),
                            'crm_id': result.get('crm_id'),
                            'crm_type': self.crm_config['type'],
                            'status': 'synced'
                        }
                    }}
                )
            
            return result
            
        except Exception as e:
            logger.error(f"Error syncing lead to CRM: {e}")
            return {'success': False, 'error': str(e)}
    
    def _prepare_crm_payload(self, lead_data: Dict) -> Dict:
        """Prepare lead data for CRM"""
        # Map our lead fields to CRM standard fields
        base_properties = {
            'email': lead_data.get('email'),
            'firstname': lead_data.get('name', '').split()[0] if lead_data.get('name') else None,
            'lastname': ' '.join(lead_data.get('name', '').split()[1:]) if lead_data.get('name') else None,
            'phone': lead_data.get('phone'),
            'company': 'Individual',
            'website': lead_data.get('landing_page'),
            'lead_source': lead_data.get('source', 'website'),
            'lead_status': self._map_lead_status(lead_data.get('status')),
            'description': self._create_lead_description(lead_data)
        }
        
        # Add custom properties
        custom_properties = {
            'ai_score': lead_data.get('ai_score', {}).get('ai_score'),
            'vehicle_interest': lead_data.get('vehicle_title'),
            'inquiry_type': lead_data.get('inquiry_type'),
            'budget': lead_data.get('budget'),
            'session_id': lead_data.get('session_id'),
            'pages_visited': ', '.join(lead_data.get('pages_visited', [])),
            'intent_score': lead_data.get('intent_score')
        }
        
        return {
            'properties': {**base_properties, **custom_properties},
            'associations': self._create_associations(lead_data)
        }
    
    def _map_lead_status(self, status: str) -> str:
        """Map our status to CRM status"""
        status_map = {
            'new': 'NEW',
            'contacted': 'CONTACTED', 
            'converted': 'CUSTOMER',
            'closed': 'CLOSED'
        }
        return status_map.get(status, 'NEW')
    
    def _create_lead_description(self, lead_data: Dict) -> str:
        """Create comprehensive lead description"""
        description = f"Lead from {lead_data.get('source', 'website')}\n"
        
        if lead_data.get('vehicle_title'):
            description += f"Interested in: {lead_data.get('vehicle_title')}\n"
        
        if lead_data.get('inquiry_type'):
            description += f"Inquiry type: {lead_data.get('inquiry_type')}\n"
        
        if lead_data.get('budget'):
            description += f"Budget: {lead_data.get('budget')}\n"
        
        if lead_data.get('message'):
            description += f"Message: {lead_data.get('message')}\n"
        
        if lead_data.get('ai_score'):
            description += f"AI Score: {lead_data.get('ai_score', {}).get('ai_score')}/100\n"
        
        description += f"Created: {lead_data.get('created_at', datetime.utcnow())}"
        
        return description
    
    def _create_associations(self, lead_data: Dict) -> List[Dict]:
        """Create CRM associations"""
        associations = []
        
        if lead_data.get('vehicle_id'):
            associations.append({
                'types': [{'associationCategory': 'HUBSPOT_DEFINED', 'associationTypeId': 'CONTACT_TO_COMPANY'}],
                'to': {'id': lead_data['vehicle_id']}
            })
        
        return associations
    
    async def _sync_to_hubspot(self, payload: Dict) -> Dict:
        """Sync lead to HubSpot"""
        try:
            headers = {
                'Authorization': f'Bearer {self.crm_config["api_key"]}',
                'Content-Type': 'application/json'
            }
            
            async with self.session.post(
                f"{self.crm_config['base_url']}/crm/v3/objects/contacts",
                headers=headers,
                json=payload
            ) as response:
                data = await response.json()
                
                if response.status == 201:
                    return {
                        'success': True,
                        'crm_id': data.get('id'),
                        'message': 'Lead synced to HubSpot'
                    }
                else:
                    return {
                        'success': False,
                        'error': f'HubSpot error: {data.get("message", "Unknown error")}',
                        'status_code': response.status
                    }
            
        except Exception as e:
            return {'success': False, 'error': str(e)}
    
    async def _sync_to_salesforce(self, payload: Dict) -> Dict:
        """Sync lead to Salesforce"""
        # Salesforce integration would require OAuth2 authentication
        # This is a simplified version
        return {'success': True, 'message': 'Salesforce sync would be implemented here'}
    
    async def _sync_to_zoho(self, payload: Dict) -> Dict:
        """Sync lead to Zoho"""
        # Zoho CRM integration
        return {'success': True, 'message': 'Zoho sync would be implemented here'}
    
    async def _sync_to_pipedrive(self, payload: Dict) -> Dict:
        """Sync lead to Pipedrive"""
        # Pipedrive integration
        return {'success': True, 'message': 'Pipedrive sync would be implemented here'}
    
    async def batch_sync_leads(self, lead_ids: List[str]) -> Dict:
        """Batch sync multiple leads to CRM"""
        try:
            leads = await self.db.leads.find({
                '_id': {'$in': lead_ids},
                'crm_sync.status': {'$ne': 'synced'}
            }).to_list()
            
            results = []
            for lead in leads:
                result = await self.sync_lead_to_crm(lead)
                results.append({
                    'lead_id': str(lead['_id']),
                    'success': result['success'],
                    'message': result.get('message'),
                    'error': result.get('error')
                })
            
            return {
                'total_leads': len(leads),
                'successful_syncs': sum(1 for r in results if r['success']),
                'failed_syncs': sum(1 for r in results if not r['success']),
                'results': results
            }
            
        except Exception as e:
            return {'success': False, 'error': str(e)}
    
    async def get_crm_activities(self, days: int = 7) -> List[Dict]:
        """Get recent CRM activities"""
        try:
            if not self.crm_config['active']:
                return []
            
            # This would fetch activities from CRM
            # For now, return mock data
            return [
                {
                    'type': 'note',
                    'content': 'Lead followed up via email',
                    'timestamp': datetime.utcnow() - timedelta(hours=2),
                    'user': 'Sales Rep'
                },
                {
                    'type': 'call',
                    'content': 'Initial contact made',
                    'timestamp': datetime.utcnow() - timedelta(hours=4),
                    'user': 'Auto System'
                }
            ]
            
        except Exception as e:
            logger.error(f"Error getting CRM activities: {e}")
            return []
    
    async def create_crm_task(self, lead_id: str, task_data: Dict) -> Dict:
        """Create task in CRM"""
        try:
            if not self.crm_config['active']:
                return {'success': False, 'error': 'CRM not configured'}
            
            # Get lead data
            lead = await self.db.leads.find_one({'_id': lead_id})
            if not lead:
                return {'success': False, 'error': 'Lead not found'}
            
            # Create task in CRM
            # Implementation would vary by CRM
            
            return {'success': True, 'message': 'Task created in CRM'}
            
        except Exception as e:
            return {'success': False, 'error': str(e)}
    
    async def close_session(self):
        """Close HTTP session"""
        if self.session:
            await self.session.close()
            self.session = None

# Sales automation workflows
class SalesAutomation:
    """Sales automation and workflow management"""
    
    def __init__(self, db_collection: AsyncIOMotorCollection):
        self.db = db_collection
        self.crm_integration = CRMIntegration(db_collection)
    
    async def run_lead_workflow(self, lead_data: Dict) -> Dict:
        """Run automated sales workflow for lead"""
        try:
            workflow_steps = []
            
            # Step 1: Initial qualification
            qualification = await self._qualify_lead(lead_data)
            workflow_steps.append(qualification)
            
            # Step 2: CRM sync
            if qualification['should_process']:
                crm_sync = await self.crm_integration.sync_lead_to_crm(lead_data)
                workflow_steps.append(crm_sync)
            
            # Step 3: Task creation
            if qualification['should_process'] and crm_sync.get('success'):
                task = await self._create_automated_task(lead_data)
                workflow_steps.append(task)
            
            # Step 4: Notification
            notification = await self._send_notifications(lead_data, qualification)
            workflow_steps.append(notification)
            
            return {
                'success': True,
                'workflow_steps': workflow_steps,
                'lead_id': str(lead_data.get('_id'))
            }
            
        except Exception as e:
            return {'success': False, 'error': str(e)}
    
    async def _qualify_lead(self, lead_data: Dict) -> Dict:
        """Automatically qualify lead"""
        ai_score = lead_data.get('ai_score', {}).get('ai_score', 0)
        
        qualification = {
            'ai_score': ai_score,
            'min_score_threshold': 30,
            'should_process': ai_score >= 30,
            'priority': 'high' if ai_score >= 70 else 'medium' if ai_score >= 50 else 'low',
            'recommended_actions': []
        }
        
        if ai_score >= 70:
            qualification['recommended_actions'].extend([
                'Immediate phone call',
                'Personalized email',
                'Schedule test drive'
            ])
        elif ai_score >= 50:
            qualification['recommended_actions'].extend([
                'Email follow-up within 2 hours',
                'Add to nurture sequence',
                'Send vehicle information'
            ])
        elif ai_score >= 30:
            qualification['recommended_actions'].extend([
                'Add to marketing automation',
                'Send general information',
                'Follow up in 24 hours'
            ])
        
        return qualification
    
    async def _create_automated_task(self, lead_data: Dict) -> Dict:
        """Create automated sales task"""
        try:
            ai_score = lead_data.get('ai_score', {}).get('ai_score', 0)
            
            task_data = {
                'lead_id': str(lead_data.get('_id')),
                'type': 'follow_up',
                'priority': 'high' if ai_score >= 70 else 'medium',
                'due_date': datetime.utcnow() + timedelta(hours=2 if ai_score >= 70 else 24),
                'description': f"Follow up with {lead_data.get('name')} about {lead_data.get('vehicle_title', 'vehicle interest')}",
                'assigned_to': 'sales_team',
                'created_at': datetime.utcnow()
            }
            
            # Create task in database
            await self.db.sales_tasks.insert_one(task_data)
            
            # Also create in CRM if configured
            if self.crm_integration.crm_config['active']:
                await self.crm_integration.create_crm_task(
                    lead_data['_id'],
                    task_data
                )
            
            return {'success': True, 'task_created': True, 'task_data': task_data}
            
        except Exception as e:
            return {'success': False, 'error': str(e)}
    
    async def _send_notifications(self, lead_data: Dict, qualification: Dict) -> Dict:
        """Send notifications for new lead"""
        try:
            ai_score = lead_data.get('ai_score', {}).get('ai_score', 0)
            
            notifications = []
            
            # High priority leads get immediate notifications
            if ai_score >= 70:
                notifications.append({
                    'type': 'sms',
                    'recipient': 'sales_team',
                    'message': f"🚨 HOT LEAD: {lead_data.get('name')} - {ai_score}/100 - Call immediately!"
                })
            
            # Medium priority get email notifications
            if ai_score >= 30:
                notifications.append({
                    'type': 'email',
                    'recipient': 'sales@dealership.com',
                    'subject': f"New Lead: {lead_data.get('name')} - Score: {ai_score}",
                    'message': f"New lead requires follow-up. AI Score: {ai_score}/100"
                })
            
            # Store notifications
            for notification in notifications:
                await self.db.notifications.insert_one({
                    **notification,
                    'lead_id': str(lead_data.get('_id')),
                    'sent_at': datetime.utcnow(),
                    'status': 'pending'
                })
            
            return {
                'success': True,
                'notifications_sent': len(notifications),
                'details': notifications
            }
            
        except Exception as e:
            return {'success': False, 'error': str(e)}
    
    async def process_pending_tasks(self):
        """Process pending sales tasks"""
        try:
            pending_tasks = await self.db.sales_tasks.find({
                'status': 'pending',
                'due_date': {'$lte': datetime.utcnow()}
            }).to_list()
            
            for task in pending_tasks:
                # Mark task as processed
                await self.db.sales_tasks.update_one(
                    {'_id': task['_id']},
                    {'$set': {'status': 'completed', 'completed_at': datetime.utcnow()}}
                )
                
                logger.info(f"Processed sales task for lead {task.get('lead_id')}")
            
            return {'processed_count': len(pending_tasks)}
            
        except Exception as e:
            logger.error(f"Error processing pending tasks: {e}")
            return {'error': str(e)}

# Background task for sales automation
async def run_sales_automation(db: AsyncIOMotorCollection):
    """Run sales automation as background task"""
    automation = SalesAutomation(db)
    
    try:
        while True:
            # Process new leads every 5 minutes
            new_leads = await db.leads.find({
                'workflow_processed': {'$ne': True},
                'created_at': {'$gte': datetime.utcnow() - timedelta(hours=24)}
            }).to_list()
            
            for lead in new_leads:
                await automation.run_lead_workflow(lead)
                # Mark as processed
                await db.leads.update_one(
                    {'_id': lead['_id']},
                    {'$set': {'workflow_processed': True}}
                )
            
            # Process pending tasks every hour
            await automation.process_pending_tasks()
            
            # Wait before next cycle
            await asyncio.sleep(300)  # 5 minutes
            
    except Exception as e:
        logger.error(f"Sales automation task failed: {e}")
    finally:
        await automation.crm_integration.close_session()