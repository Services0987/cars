"""
Multi-Channel Marketing Automation System
Handles email, SMS, and social media marketing campaigns
"""

import asyncio
import logging
from datetime import datetime, timedelta
from typing import Dict, List, Optional, Any
from motor.motor_asyncio import AsyncIOMotorCollection
import aiohttp
import json
import random

logger = logging.getLogger(__name__)

class MarketingAutomation:
    """Multi-channel marketing automation system"""
    
    def __init__(self, db_collection: AsyncIOMotorCollection):
        self.db = db_collection
        self.session = None
        self.email_service = None
        self.sms_service = None
        
    async def init_session(self):
        """Initialize async HTTP session"""
        if not self.session:
            self.session = aiohttp.ClientSession()
    
    async def configure_services(self, email_config: Dict, sms_config: Dict):
        """Configure email and SMS services"""
        try:
            self.email_service = email_config
            self.sms_service = sms_config
            
            await self.db.marketing_config.update_one(
                {'_id': 'services'},
                {'$set': {
                    'email': email_config,
                    'sms': sms_config,
                    'configured_at': datetime.utcnow()
                }},
                upsert=True
            )
            
            logger.info("Marketing services configured successfully")
            return {'success': True, 'message': 'Services configured'}
            
        except Exception as e:
            logger.error(f"Error configuring marketing services: {e}")
            return {'success': False, 'error': str(e)}
    
    async def create_campaign(self, campaign_data: Dict) -> Dict:
        """Create new marketing campaign"""
        try:
            campaign = {
                'name': campaign_data['name'],
                'type': campaign_data['type'],  # 'email', 'sms', 'social'
                'audience': campaign_data.get('audience', 'all'),
                'content': campaign_data['content'],
                'schedule': campaign_data.get('schedule', 'immediate'),
                'status': 'draft',
                'created_at': datetime.utcnow(),
                'stats': {
                    'sent': 0,
                    'delivered': 0,
                    'opened': 0,
                    'clicked': 0,
                    'converted': 0
                }
            }
            
            result = await self.db.marketing_campaigns.insert_one(campaign)
            
            # If scheduled for immediate send, start campaign
            if campaign_data.get('schedule') == 'immediate':
                await self.start_campaign(str(result.inserted_id))
            
            return {
                'success': True,
                'campaign_id': str(result.inserted_id),
                'message': 'Campaign created successfully'
            }
            
        except Exception as e:
            logger.error(f"Error creating campaign: {e}")
            return {'success': False, 'error': str(e)}
    
    async def start_campaign(self, campaign_id: str) -> Dict:
        """Start a marketing campaign"""
        try:
            campaign = await self.db.marketing_campaigns.find_one({'_id': campaign_id})
            if not campaign:
                return {'success': False, 'error': 'Campaign not found'}
            
            # Get audience based on campaign type
            audience = await self._get_campaign_audience(campaign)
            
            # Send campaign based on type
            if campaign['type'] == 'email':
                result = await self._send_email_campaign(campaign, audience)
            elif campaign['type'] == 'sms':
                result = await self._send_sms_campaign(campaign, audience)
            elif campaign['type'] == 'social':
                result = await self._run_social_campaign(campaign, audience)
            else:
                return {'success': False, 'error': 'Unknown campaign type'}
            
            # Update campaign status
            await self.db.marketing_campaigns.update_one(
                {'_id': campaign_id},
                {'$set': {
                    'status': 'running',
                    'started_at': datetime.utcnow(),
                    'stats.sent': len(audience)
                }}
            )
            
            return {
                'success': True,
                'sent_count': len(audience),
                'campaign_type': campaign['type']
            }
            
        except Exception as e:
            logger.error(f"Error starting campaign: {e}")
            return {'success': False, 'error': str(e)}
    
    async def _get_campaign_audience(self, campaign: Dict) -> List[Dict]:
        """Get audience for campaign"""
        audience_type = campaign.get('audience', 'all')
        
        if audience_type == 'all':
            # All leads
            return await self.db.leads.find({
                'email': {'$exists': True, '$ne': ''}
            }).to_list()
        
        elif audience_type == 'hot_leads':
            # High intent leads
            return await self.db.leads.find({
                'ai_score.ai_score': {'$gte': 70},
                'email': {'$exists': True, '$ne': ''}
            }).to_list()
        
        elif audience_type == 'abandoned_carts':
            # Visitors who didn't convert
            return await self.db.leads.find({
                'status': {'$ne': 'converted'},
                'intent_score': {'$gte': 40},
                'email': {'$exists': True, '$ne': ''}
            }).to_list()
        
        elif audience_type == 'past_customers':
            # Previous customers
            return await self.db.leads.find({
                'status': 'converted',
                'email': {'$exists': True, '$ne': ''}
            }).to_list()
        
        else:
            return []
    
    async def _send_email_campaign(self, campaign: Dict, audience: List[Dict]) -> Dict:
        """Send email campaign"""
        try:
            if not self.email_service:
                return {'success': False, 'error': 'Email service not configured'}
            
            await self.init_session()
            
            # Prepare email content
            email_content = self._prepare_email_content(campaign['content'], campaign['type'])
            
            # Send emails (in production, this would use a proper email service)
            sent_count = 0
            for lead in audience:
                if lead.get('email'):
                    # Simulate email sending
                    sent_count += 1
                    
                    # Track email send
                    await self._track_email_send(lead, campaign)
            
            return {'success': True, 'sent_count': sent_count}
            
        except Exception as e:
            return {'success': False, 'error': str(e)}
    
    async def _send_sms_campaign(self, campaign: Dict, audience: List[Dict]) -> Dict:
        """Send SMS campaign"""
        try:
            if not self.sms_service:
                return {'success': False, 'error': 'SMS service not configured'}
            
            await self.init_session()
            
            # Prepare SMS content
            sms_content = self._prepare_sms_content(campaign['content'])
            
            # Send SMS (in production, this would use a proper SMS service)
            sent_count = 0
            for lead in audience:
                if lead.get('phone') and lead.get('phone') != 'N/A':
                    # Simulate SMS sending
                    sent_count += 1
                    
                    # Track SMS send
                    await self._track_sms_send(lead, campaign)
            
            return {'success': True, 'sent_count': sent_count}
            
        except Exception as e:
            return {'success': False, 'error': str(e)}
    
    async def _run_social_campaign(self, campaign: Dict, audience: List[Dict]) -> Dict:
        """Run social media campaign"""
        # Social media campaigns would be handled differently
        # This could integrate with Facebook Ads, Google Ads, etc.
        
        return {'success': True, 'message': 'Social campaign would be executed here'}
    
    def _prepare_email_content(self, content: Dict, campaign_type: str) -> Dict:
        """Prepare email content with personalization"""
        # Email templates for different campaign types
        templates = {
            'newsletter': {
                'subject': "🚗 Latest Vehicles & Special Offers - {month} {year}",
                'body': """
Hi {name},

Check out our latest vehicles and exclusive offers:

{content}

Best regards,
The {dealership_name} Team
                """
            },
            'promotional': {
                'subject': "🎁 Special Offer Just For You, {name}!",
                'body': """
Hi {name},

We have a special offer waiting for you:

{content}

This offer is exclusive and won't last long!

Best regards,
{dealership_name}
                """
            },
            'abandoned_cart': {
                'subject': "👀 Still Interested in Your {vehicle_title}?",
                'body': """
Hi {name},

We noticed you were looking at our {vehicle_title} but didn't complete your inquiry.

We'd like to offer you a special discount:

{special_offer}

Let us know if you have any questions!

Best regards,
{dealership_name}
                """
            }
        }
        
        return templates.get(campaign_type, templates['newsletter'])
    
    def _prepare_sms_content(self, content: Dict) -> str:
        """Prepare SMS content (short and concise)"""
        # SMS messages need to be short and impactful
        sms_templates = [
            "Hi {name}! Special offer on {vehicle_title}: {offer}. Reply STOP to opt out.",
            "{name}, your {dealership_name} offer: {offer}. Valid 48h. Call {phone}.",
            "{dealership_name} alert: {offer} for {name}. Text back for details."
        ]
        
        return random.choice(sms_templates)
    
    async def _track_email_send(self, lead: Dict, campaign: Dict):
        """Track email send for analytics"""
        try:
            await self.db.marketing_tracking.insert_one({
                'lead_id': str(lead['_id']),
                'campaign_id': str(campaign['_id']),
                'type': 'email',
                'sent_at': datetime.utcnow(),
                'status': 'sent',
                'email': lead.get('email'),
                'content_hash': hash(str(campaign['content']))
            })
        except Exception as e:
            logger.error(f"Error tracking email send: {e}")
    
    async def _track_sms_send(self, lead: Dict, campaign: Dict):
        """Track SMS send for analytics"""
        try:
            await self.db.marketing_tracking.insert_one({
                'lead_id': str(lead['_id']),
                'campaign_id': str(campaign['_id']),
                'type': 'sms',
                'sent_at': datetime.utcnow(),
                'status': 'sent',
                'phone': lead.get('phone'),
                'content_hash': hash(str(campaign['content']))
            })
        except Exception as e:
            logger.error(f"Error tracking SMS send: {e}")
    
    async def get_campaign_analytics(self, campaign_id: str) -> Dict:
        """Get analytics for a campaign"""
        try:
            campaign = await self.db.marketing_campaigns.find_one({'_id': campaign_id})
            if not campaign:
                return {'success': False, 'error': 'Campaign not found'}
            
            # Get tracking data
            tracking_data = await self.db.marketing_tracking.find({
                'campaign_id': campaign_id
            }).to_list()
            
            # Calculate metrics
            sent = len(tracking_data)
            delivered = sum(1 for t in tracking_data if t.get('status') == 'delivered')
            opened = sum(1 for t in tracking_data if t.get('opened_at'))
            clicked = sum(1 for t in tracking_data if t.get('clicked_at'))
            
            # Get conversions from this campaign
            conversions = await self.db.leads.count_documents({
                'conversion_source': campaign_id,
                'status': 'converted'
            })
            
            return {
                'success': True,
                'campaign_name': campaign['name'],
                'metrics': {
                    'sent': sent,
                    'delivered': delivered,
                    'opened': opened,
                    'clicked': clicked,
                    'converted': conversions,
                    'open_rate': (opened / sent * 100) if sent > 0 else 0,
                    'click_rate': (clicked / sent * 100) if sent > 0 else 0,
                    'conversion_rate': (conversions / sent * 100) if sent > 0 else 0
                },
                'time_period': {
                    'started': campaign.get('started_at'),
                    'ended': campaign.get('ended_at')
                }
            }
            
        except Exception as e:
            return {'success': False, 'error': str(e)}
    
    async def create_automated_workflows(self):
        """Create automated marketing workflows"""
        try:
            # Welcome series for new leads
            welcome_series = await self.create_campaign({
                'name': 'Welcome Series - New Leads',
                'type': 'email',
                'audience': 'all',
                'content': {
                    'subject': 'Welcome to {dealership_name}!',
                    'body': 'Thank you for your interest. Here\'s what we can offer...'
                },
                'schedule': 'immediate'
            })
            
            # Abandoned cart recovery
            abandoned_cart_series = await self.create_campaign({
                'name': 'Abandoned Cart Recovery',
                'type': 'email',
                'audience': 'abandoned_carts',
                'content': {
                    'subject': 'Complete Your Vehicle Inquiry - Special Offer!',
                    'body': 'We noticed you didn\'t finish. Here\'s a special discount...'
                },
                'schedule': 'immediate'
            })
            
            # Re-engagement campaign
            reengagement_series = await self.create_campaign({
                'name': 'Re-engagement Campaign',
                'type': 'email',
                'audience': 'past_customers',
                'content': {
                    'subject': 'Time for an Upgrade? Special Loyalty Offer!',
                    'body': 'As a valued past customer, here\'s an exclusive offer...'
                },
                'schedule': 'immediate'
            })
            
            return {
                'success': True,
                'workflows_created': [
                    welcome_series.get('campaign_id'),
                    abandoned_cart_series.get('campaign_id'),
                    reengagement_series.get('campaign_id')
                ]
            }
            
        except Exception as e:
            return {'success': False, 'error': str(e)}
    
    async def close_session(self):
        """Close HTTP session"""
        if self.session:
            await self.session.close()
            self.session = None

# Lead nurturing sequences
class LeadNurturing:
    """Lead nurturing and follow-up sequences"""
    
    def __init__(self, db_collection: AsyncIOMotorCollection):
        self.db = db_collection
        self.marketing = MarketingAutomation(db_collection)
    
    async def start_nurturing_sequence(self, lead_data: Dict) -> Dict:
        """Start nurturing sequence for lead"""
        try:
            ai_score = lead_data.get('ai_score', {}).get('ai_score', 0)
            
            if ai_score >= 70:
                # Hot leads - immediate aggressive follow-up
                sequence = await self._create_hot_lead_sequence(lead_data)
            elif ai_score >= 50:
                # Warm leads - educational nurturing
                sequence = await self._create_warm_lead_sequence(lead_data)
            elif ai_score >= 30:
                # Cool leads - brand building
                sequence = await self._create_cool_lead_sequence(lead_data)
            else:
                # Cold leads - general awareness
                sequence = await self._create_cold_lead_sequence(lead_data)
            
            # Mark lead as in nurturing
            await self.db.leads.update_one(
                {'_id': lead_data['_id']},
                {'$set': {
                    'nurturing_status': 'active',
                    'nurturing_sequence': sequence['sequence_id'],
                    'nurturing_started': datetime.utcnow()
                }}
            )
            
            return {
                'success': True,
                'sequence_id': sequence['sequence_id'],
                'steps_count': sequence['steps_count'],
                'lead_score': ai_score
            }
            
        except Exception as e:
            return {'success': False, 'error': str(e)}
    
    async def _create_hot_lead_sequence(self, lead_data: Dict) -> Dict:
        """Create nurturing sequence for hot leads"""
        sequence = {
            'name': 'Hot Lead - Immediate Follow-up',
            'lead_id': str(lead_data['_id']),
            'priority': 'high',
            'steps': [
                {
                    'type': 'email',
                    'delay_minutes': 0,
                    'content': {
                        'subject': f"Immediate Response: Your {lead_data.get('vehicle_title')} Inquiry",
                        'body': "Thank you for your interest! Let's get you that vehicle..."
                    }
                },
                {
                    'type': 'sms',
                    'delay_minutes': 30,
                    'content': {
                        'message': "Hi {name}! We're ready to help with your {vehicle_title}. Call us at {phone}."
                    }
                },
                {
                    'type': 'email',
                    'delay_minutes': 1440,  # 24 hours
                    'content': {
                        'subject': "Follow-up: Special Offer on Your Vehicle",
                        'body': "Here's an exclusive offer for you..."
                    }
                }
            ],
            'created_at': datetime.utcnow()
        }
        
        result = await self.db.nurturing_sequences.insert_one(sequence)
        return {
            'sequence_id': str(result.inserted_id),
            'steps_count': len(sequence['steps'])
        }
    
    async def _create_warm_lead_sequence(self, lead_data: Dict) -> Dict:
        """Create nurturing sequence for warm leads"""
        sequence = {
            'name': 'Warm Lead - Educational Nurturing',
            'lead_id': str(lead_data['_id']),
            'priority': 'medium',
            'steps': [
                {
                    'type': 'email',
                    'delay_minutes': 60,  # 1 hour
                    'content': {
                        'subject': "More About Your Vehicle Interest",
                        'body': "Here's more information about the features and benefits..."
                    }
                },
                {
                    'type': 'email',
                    'delay_minutes': 4320,  # 3 days
                    'content': {
                        'subject': "Customer Reviews & Testimonials",
                        'body': "See what other customers are saying about this vehicle..."
                    }
                },
                {
                    'type': 'sms',
                    'delay_minutes': 10080,  # 7 days
                    'content': {
                        'message': "Still interested? We have new inventory arriving soon!"
                    }
                }
            ],
            'created_at': datetime.utcnow()
        }
        
        result = await self.db.nurturing_sequences.insert_one(sequence)
        return {
            'sequence_id': str(result.inserted_id),
            'steps_count': len(sequence['steps'])
        }
    
    async def _create_cool_lead_sequence(self, lead_data: Dict) -> Dict:
        """Create nurturing sequence for cool leads"""
        sequence = {
            'name': 'Cool Lead - Brand Building',
            'lead_id': str(lead_data['_id']),
            'priority': 'low',
            'steps': [
                {
                    'type': 'email',
                    'delay_minutes': 1440,  # 1 day
                    'content': {
                        'subject': "Welcome to Our Dealership Family",
                        'body': "Learn about our commitment to customer service..."
                    }
                },
                {
                    'type': 'email',
                    'delay_minutes': 10080,  # 7 days
                    'content': {
                        'subject': "Industry Insights & Tips",
                        'body': "Helpful tips for vehicle maintenance and ownership..."
                    }
                },
                {
                    'type': 'email',
                    'delay_minutes': 20160,  # 14 days
                    'content': {
                        'subject': "Seasonal Special Offers",
                        'body': "Check out our current seasonal promotions..."
                    }
                }
            ],
            'created_at': datetime.utcnow()
        }
        
        result = await self.db.nurturing_sequences.insert_one(sequence)
        return {
            'sequence_id': str(result.inserted_id),
            'steps_count': len(sequence['steps'])
        }
    
    async def _create_cold_lead_sequence(self, lead_data: Dict) -> Dict:
        """Create nurturing sequence for cold leads"""
        sequence = {
            'name': 'Cold Lead - General Awareness',
            'lead_id': str(lead_data['_id']),
            'priority': 'very_low',
            'steps': [
                {
                    'type': 'email',
                    'delay_minutes': 2880,  # 2 days
                    'content': {
                        'subject': "Discover Our Vehicle Selection",
                        'body': "Browse our complete inventory of quality vehicles..."
                    }
                },
                {
                    'type': 'email',
                    'delay_minutes': 20160,  # 14 days
                    'content': {
                        'subject': "Why Choose Us?",
                        'body': "Learn about our dealership advantages and customer benefits..."
                    }
                }
            ],
            'created_at': datetime.utcnow()
        }
        
        result = await self.db.nurturing_sequences.insert_one(sequence)
        return {
            'sequence_id': str(result.inserted_id),
            'steps_count': len(sequence['steps'])
        }
    
    async def _process_sequence_steps(self, sequence: Dict):
        """Process steps for a nurturing sequence"""
        try:
            current_time = datetime.utcnow()
            
            for step in sequence.get('steps', []):
                step_time = sequence['created_at'] + timedelta(minutes=step['delay_minutes'])
                
                # Check if step should be executed
                if not step.get('executed') and current_time >= step_time:
                    # Execute step based on type
                    if step['type'] == 'email':
                        await self._execute_email_step(sequence, step)
                    elif step['type'] == 'sms':
                        await self._execute_sms_step(sequence, step)
                    
                    # Mark step as executed
                    await self.db.nurturing_sequences.update_one(
                        {'_id': sequence['_id'], 'steps.delay_minutes': step['delay_minutes']},
                        {'$set': {'steps.$.executed': True, 'steps.$.executed_at': current_time}}
                    )
                    
        except Exception as e:
            logger.error(f"Error processing sequence steps: {e}")
    
    async def _execute_email_step(self, sequence: Dict, step: Dict):
        """Execute email nurturing step"""
        try:
            lead = await self.db.leads.find_one({'_id': sequence['lead_id']})
            if lead and lead.get('email'):
                # Send email using marketing system
                await self.marketing._send_email_campaign({
                    'content': step['content']
                }, [lead])
                
        except Exception as e:
            logger.error(f"Error executing email step: {e}")
    
    async def _execute_sms_step(self, sequence: Dict, step: Dict):
        """Execute SMS nurturing step"""
        try:
            lead = await self.db.leads.find_one({'_id': sequence['lead_id']})
            if lead and lead.get('phone'):
                # Send SMS using marketing system
                await self.marketing._send_sms_campaign({
                    'content': step['content']
                }, [lead])
                
        except Exception as e:
            logger.error(f"Error executing SMS step: {e}")
    
    async def process_nurturing_sequences(self):
        """Process active nurturing sequences"""
        try:
            active_sequences = await self.db.nurturing_sequences.find({
                'status': 'active'
            }).to_list()
            
            for sequence in active_sequences:
                await self._process_sequence_steps(sequence)
            
            return {'processed_sequences': len(active_sequences)}
            
        except Exception as e:
            logger.error(f"Error processing nurturing sequences: {e}")
            return {'error': str(e)}

# Background task for marketing automation
async def run_marketing_automation(db: AsyncIOMotorCollection):
    """Run marketing automation as background task"""
    marketing = MarketingAutomation(db)
    nurturing = LeadNurturing(db)
    
    try:
        # Create automated workflows on startup
        await marketing.create_automated_workflows()
        
        while True:
            # Process nurturing sequences every hour
            await nurturing.process_nurturing_sequences()
            
            # Check for campaigns to send
            pending_campaigns = await db.marketing_campaigns.find({
                'status': 'scheduled',
                'schedule_time': {'$lte': datetime.utcnow()}
            }).to_list()
            
            for campaign in pending_campaigns:
                await marketing.start_campaign(str(campaign['_id']))
            
            # Wait before next cycle
            await asyncio.sleep(3600)  # 1 hour
            
    except Exception as e:
        logger.error(f"Marketing automation task failed: {e}")
    finally:
        await marketing.close_session()