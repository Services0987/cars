"""
Automated Multi-Channel Messaging System
Sends personalized follow-up messages via email, SMS, and other channels
"""

import asyncio
import logging
from datetime import datetime, timedelta
from typing import Dict, List, Optional, Any
import aiohttp
import json
from motor.motor_asyncio import AsyncIOMotorCollection

logger = logging.getLogger(__name__)

class AutomatedMessagingSystem:
    """Automated multi-channel messaging system for lead follow-up"""
    
    def __init__(self, db_collection: AsyncIOMotorCollection):
        self.db = db_collection
        self.session = None
        
    async def init_session(self):
        """Initialize async HTTP session"""
        if not self.session:
            self.session = aiohttp.ClientSession()
    
    async def send_follow_up_message(self, lead_data: Dict, message_type: str = "initial") -> Dict:
        """Send automated follow-up message to lead"""
        try:
            await self.init_session()
            
            # Determine best channel for this lead
            channel = self._determine_best_channel(lead_data)
            
            # Generate personalized message
            message_template = self._get_message_template(lead_data, message_type, channel)
            personalized_message = self._personalize_message(message_template, lead_data)
            
            # Prepare message data
            message_data = {
                'lead_id': str(lead_data.get('_id')),
                'channel': channel,
                'message_type': message_type,
                'content': personalized_message,
                'recipient': self._get_recipient_info(lead_data, channel),
                'scheduled_for': datetime.utcnow(),
                'status': 'pending'
            }
            
            # Send message based on channel
            send_result = await self._send_via_channel(channel, message_data)
            
            # Update message status
            message_data['status'] = send_result['status']
            message_data['message_id'] = send_result.get('message_id')
            message_data['sent_at'] = datetime.utcnow() if send_result['success'] else None
            message_data['error'] = send_result.get('error')
            
            # Store message in database
            await self.db.messages.insert_one(message_data)
            
            # Update lead with communication history
            await self._update_lead_communication(lead_data, message_data)
            
            logger.info(f"Sent {message_type} message via {channel} to lead {lead_data.get('_id')}")
            
            return {
                'success': send_result['success'],
                'channel': channel,
                'message_id': message_data.get('message_id'),
                'status': message_data['status']
            }
            
        except Exception as e:
            logger.error(f"Error sending follow-up message: {e}")
            return {
                'success': False,
                'error': str(e),
                'channel': 'unknown'
            }
    
    def _determine_best_channel(self, lead_data: Dict) -> str:
        """Determine the best communication channel for this lead"""
        # Check preferred contact method
        preferred_contact = lead_data.get('preferred_contact', '').lower()
        
        if preferred_contact == 'email':
            return 'email'
        elif preferred_contact == 'phone':
            return 'sms'
        
        # Check contact information availability
        has_email = bool(lead_data.get('email')) and lead_data.get('email') != 'chat@noemail.com'
        has_phone = bool(lead_data.get('phone')) and lead_data.get('phone') != 'N/A'
        
        # Channel priority based on lead score and availability
        ai_score = lead_data.get('ai_score', {}).get('ai_score', 0)
        
        if ai_score >= 80 and has_phone:  # High priority leads get SMS
            return 'sms'
        elif has_email:
            return 'email'
        elif has_phone:
            return 'sms'
        else:
            return 'email'  # Fallback to email (should have at least one)
    
    def _get_message_template(self, lead_data: Dict, message_type: str, channel: str) -> Dict:
        """Get appropriate message template"""
        # Base templates for different scenarios
        templates = {
            'initial': {
                'email': {
                    'subject': "Thank you for your interest in our vehicles",
                    'body': """Hi {name},

Thank you for visiting {dealership_name} and showing interest in our {vehicle_interests}.

I noticed you were looking at our inventory and wanted to personally follow up. We have some great options available that match what you're looking for.

Would you like me to:
- Schedule a test drive?
- Provide more information about specific vehicles?
- Discuss financing options?

Best regards,
{sales_rep_name}
{dealership_name}
{phone_number}"""
                },
                'sms': {
                    'body': "Hi {name}! Thanks for visiting {dealership_name}. We have great {vehicle_interests} available. Would you like to schedule a test drive or get more info? Reply STOP to opt out."
                }
            },
            'follow_up_24h': {
                'email': {
                    'subject': "Following up on your vehicle inquiry",
                    'body': """Hi {name},

I wanted to follow up on your recent interest in our vehicles. Did you have any questions about the {vehicle_interests} you were looking at?

We currently have some special offers available:
{competitive_offers}

Let me know if you'd like to:
- Schedule a personalized video tour
- Get a detailed quote
- Discuss trade-in options

Best regards,
{sales_rep_name}
{dealership_name}"""
                },
                'sms': {
                    'body': "Hi {name}! Following up on your {vehicle_interests} interest. We have special offers available. Interested in a test drive? {phone_number}"
                }
            },
            'abandoned_cart': {
                'email': {
                    'subject': "Complete your vehicle inquiry - Special Offer Inside!",
                    'body': """Hi {name},

I noticed you were looking at our {vehicle_interests} but didn't complete your inquiry. We'd like to offer you an exclusive discount to help you make your decision:

{special_offer}

This offer is valid for the next 48 hours. Would you like to:
- Schedule a test drive?
- Get your personalized quote?
- Discuss this special offer?

Best regards,
{sales_rep_name}
{dealership_name}"""
                },
                'sms': {
                    'body': "Hi {name}! We noticed your interest in {vehicle_interests}. Here's a special offer just for you: {special_offer}. Valid 48h. {phone_number}"
                }
            }
        }
        
        return templates.get(message_type, {}).get(channel, templates['initial'][channel])
    
    def _personalize_message(self, template: Dict, lead_data: Dict) -> Dict:
        """Personalize message template with lead data"""
        personalized = template.copy()
        
        # Personalization variables
        personalization_data = {
            'name': lead_data.get('name', 'there'),
            'dealership_name': 'BuyCar Edmonton',
            'sales_rep_name': 'Our Sales Team',
            'phone_number': '+1-780-555-0123',
            'vehicle_interests': self._format_vehicle_interests(lead_data),
            'competitive_offers': self._format_competitive_offers(lead_data),
            'special_offer': self._generate_special_offer(lead_data)
        }
        
        # Replace placeholders in message body
        if 'body' in personalized:
            for key, value in personalization_data.items():
                placeholder = '{' + key + '}'
                personalized['body'] = personalized['body'].replace(placeholder, str(value))
        
        # Replace placeholders in subject
        if 'subject' in personalized:
            for key, value in personalization_data.items():
                placeholder = '{' + key + '}'
                personalized['subject'] = personalized['subject'].replace(placeholder, str(value))
        
        return personalized
    
    def _format_vehicle_interests(self, lead_data: Dict) -> str:
        """Format vehicle interests for messaging"""
        interests = lead_data.get('vehicle_interests', [])
        if not interests:
            return 'vehicles'
        
        if len(interests) == 1:
            return interests[0]
        elif len(interests) == 2:
            return f"{interests[0]} and {interests[1]}"
        else:
            return f"{', '.join(interests[:-1])}, and {interests[-1]}"
    
    def _format_competitive_offers(self, lead_data: Dict) -> str:
        """Format competitive offers for messaging"""
        offers = lead_data.get('competitive_offers', [])
        if not offers:
            return "• Competitive pricing on all models\n• Flexible financing options\n• Free test drives"
        
        offer_lines = []
        for offer in offers[:3]:  # Top 3 offers
            if 'message' in offer:
                offer_lines.append(f"• {offer['message']}")
        
        return '\n'.join(offer_lines) if offer_lines else "Special pricing available"
    
    def _generate_special_offer(self, lead_data: Dict) -> str:
        """Generate special offer based on lead data"""
        ai_score = lead_data.get('ai_score', {}).get('ai_score', 0)
        
        if ai_score >= 80:
            return "$1,500 exclusive discount + free extended warranty"
        elif ai_score >= 60:
            return "$1,000 instant savings + 0.9% financing"
        elif ai_score >= 40:
            return "$500 bonus cash + free maintenance package"
        else:
            return "Special competitive pricing + free test drive"
    
    def _get_recipient_info(self, lead_data: Dict, channel: str) -> Dict:
        """Get recipient information for the chosen channel"""
        if channel == 'email':
            return {
                'email': lead_data.get('email'),
                'name': lead_data.get('name')
            }
        elif channel == 'sms':
            return {
                'phone': lead_data.get('phone'),
                'name': lead_data.get('name')
            }
        else:
            return {'name': lead_data.get('name')}
    
    async def _send_via_channel(self, channel: str, message_data: Dict) -> Dict:
        """Send message via the specified channel"""
        try:
            if channel == 'email':
                return await self._send_email(message_data)
            elif channel == 'sms':
                return await self._send_sms(message_data)
            else:
                return {
                    'success': False,
                    'error': f'Unsupported channel: {channel}',
                    'status': 'failed'
                }
        except Exception as e:
            return {
                'success': False,
                'error': str(e),
                'status': 'failed'
            }
    
    async def _send_email(self, message_data: Dict) -> Dict:
        """Send email message (integration with email service)"""
        # In production, integrate with SendGrid, Mailgun, or similar
        # This is a simulation for demonstration
        
        try:
            # Simulate email sending
            await asyncio.sleep(0.1)  # Simulate API call
            
            # Here you would make actual API call to email service
            # response = await self.session.post(email_api_url, json={
            #     'to': message_data['recipient']['email'],
            #     'subject': message_data['content']['subject'],
            #     'body': message_data['content']['body']
            # })
            
            return {
                'success': True,
                'message_id': f'email_{datetime.utcnow().timestamp()}',
                'status': 'sent'
            }
            
        except Exception as e:
            return {
                'success': False,
                'error': str(e),
                'status': 'failed'
            }
    
    async def _send_sms(self, message_data: Dict) -> Dict:
        """Send SMS message (integration with SMS service)"""
        # In production, integrate with Twilio, Plivo, or similar
        # This is a simulation for demonstration
        
        try:
            # Simulate SMS sending
            await asyncio.sleep(0.1)  # Simulate API call
            
            # Here you would make actual API call to SMS service
            # response = await self.session.post(sms_api_url, json={
            #     'to': message_data['recipient']['phone'],
            #     'body': message_data['content']['body']
            # })
            
            return {
                'success': True,
                'message_id': f'sms_{datetime.utcnow().timestamp()}',
                'status': 'sent'
            }
            
        except Exception as e:
            return {
                'success': False,
                'error': str(e),
                'status': 'failed'
            }
    
    async def _update_lead_communication(self, lead_data: Dict, message_data: Dict):
        """Update lead with communication history"""
        try:
            communication_entry = {
                'type': message_data['message_type'],
                'channel': message_data['channel'],
                'sent_at': message_data.get('sent_at', datetime.utcnow()),
                'status': message_data['status'],
                'message_id': message_data.get('message_id')
            }
            
            await self.db.leads.update_one(
                {'_id': lead_data['_id']},
                {
                    '$push': {'communication_history': communication_entry},
                    '$set': {
                        'last_contacted': datetime.utcnow(),
                        'next_follow_up': self._calculate_next_follow_up(message_data['message_type'])
                    }
                }
            )
            
        except Exception as e:
            logger.error(f"Error updating lead communication: {e}")
    
    def _calculate_next_follow_up(self, message_type: str) -> datetime:
        """Calculate when next follow-up should occur"""
        follow_up_times = {
            'initial': timedelta(hours=24),
            'follow_up_24h': timedelta(hours=48),
            'abandoned_cart': timedelta(hours=12),
            'special_offer': timedelta(hours=6)
        }
        
        return datetime.utcnow() + follow_up_times.get(message_type, timedelta(hours=24))
    
    async def process_abandoned_carts(self):
        """Process abandoned cart leads"""
        try:
            # Find leads who showed intent but didn't convert
            abandoned_leads = await self.db.leads.find({
                'intent_score': {'$gte': 40},
                'conversion_status': {'$ne': 'converted'},
                'created_at': {'$gte': datetime.utcnow() - timedelta(hours=6)},
                'communication_history': {
                    '$not': {
                        '$elemMatch': {
                            'type': 'abandoned_cart',
                            'sent_at': {'$gte': datetime.utcnow() - timedelta(hours=24)}
                        }
                    }
                }
            }).to_list(length=50)
            
            for lead in abandoned_leads:
                await self.send_follow_up_message(lead, 'abandoned_cart')
                
                logger.info(f"Sent abandoned cart message to lead {lead.get('_id')}")
                
        except Exception as e:
            logger.error(f"Error processing abandoned carts: {e}")
    
    async def schedule_follow_ups(self):
        """Schedule follow-up messages for leads"""
        try:
            # Find leads needing follow-up
            leads_needing_follow_up = await self.db.leads.find({
                'next_follow_up': {'$lte': datetime.utcnow()},
                'conversion_status': {'$ne': 'converted'},
                'ai_score.ai_score': {'$gte': 30}
            }).to_list(length=50)
            
            for lead in leads_needing_follow_up:
                # Determine appropriate follow-up type
                last_contact = lead.get('communication_history', [])[-1] if lead.get('communication_history') else {}
                
                if last_contact.get('type') == 'initial':
                    await self.send_follow_up_message(lead, 'follow_up_24h')
                else:
                    await self.send_follow_up_message(lead, 'special_offer')
                
                logger.info(f"Sent scheduled follow-up to lead {lead.get('_id')}")
                
        except Exception as e:
            logger.error(f"Error scheduling follow-ups: {e}")
    
    async def close_session(self):
        """Close HTTP session"""
        if self.session:
            await self.session.close()
            self.session = None

# Background task for automated messaging
async def run_automated_messaging(db: AsyncIOMotorCollection):
    """Run automated messaging as background task"""
    messaging_system = AutomatedMessagingSystem(db)
    
    try:
        while True:
            # Process abandoned carts every 30 minutes
            await messaging_system.process_abandoned_carts()
            
            # Schedule follow-ups every hour
            await messaging_system.schedule_follow_ups()
            
            # Wait before next cycle
            await asyncio.sleep(1800)  # 30 minutes
            
    except Exception as e:
        logger.error(f"Automated messaging task failed: {e}")
    finally:
        await messaging_system.close_session()