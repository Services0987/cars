"""
Test Drive Booking and Management System
Focuses on lead generation and nurturing through test drives
"""

import asyncio
import logging
from datetime import datetime, timedelta
from typing import Dict, List, Optional, Any
from motor.motor_asyncio import AsyncIOMotorCollection
import aiohttp
import uuid
import random

logger = logging.getLogger(__name__)

class TestDriveBooking:
    """Test drive booking and management system"""
    
    def __init__(self, db_collection: AsyncIOMotorCollection):
        self.db = db_collection
        self.session = None
        
    async def init_session(self):
        """Initialize async HTTP session"""
        if not self.session:
            self.session = aiohttp.ClientSession()
    
    async def book_test_drive(self, booking_data: Dict) -> Dict:
        """Book a test drive"""
        try:
            # Validate booking data
            validation = await self._validate_booking_data(booking_data)
            if not validation['valid']:
                return {'success': False, 'error': validation['error']}
            
            # Generate booking ID
            booking_id = f"td_{uuid.uuid4().hex[:10]}"
            
            # Create booking record
            booking = {
                'booking_id': booking_id,
                'lead_id': booking_data['lead_id'],
                'vehicle_id': booking_data['vehicle_id'],
                'preferred_date': booking_data['preferred_date'],
                'preferred_time': booking_data['preferred_time'],
                'location': booking_data.get('location', 'dealership'),
                'status': 'pending',
                'priority': 'medium',
                'notes': booking_data.get('notes', ''),
                'created_at': datetime.utcnow(),
                'updated_at': datetime.utcnow(),
                'reminders_sent': 0,
                'follow_up_attempts': 0,
                'conversion_status': 'not_started'
            }
            
            # Insert booking
            await self.db.test_drive_bookings.insert_one(booking)
            
            # Update lead status
            await self._update_lead_status(booking_data['lead_id'], 'test_drive_booked')
            
            # Send confirmation
            await self._send_confirmation(booking)
            
            # Schedule follow-up sequence
            asyncio.create_task(self._start_follow_up_sequence(booking_id))
            
            return {
                'success': True,
                'booking_id': booking_id,
                'message': 'Test drive booked successfully. We will confirm your appointment shortly.'
            }
            
        except Exception as e:
            logger.error(f"Error booking test drive: {e}")
            return {'success': False, 'error': str(e)}
    
    async def _validate_booking_data(self, booking_data: Dict) -> Dict:
        """Validate test drive booking data"""
        required_fields = ['lead_id', 'vehicle_id', 'preferred_date', 'preferred_time']
        
        for field in required_fields:
            if field not in booking_data:
                return {'valid': False, 'error': f'Missing required field: {field}'}
        
        # Check if preferred date is in the future
        preferred_date = booking_data['preferred_date']
        if isinstance(preferred_date, str):
            preferred_date = datetime.fromisoformat(preferred_date)
        
        if preferred_date < datetime.utcnow():
            return {'valid': False, 'error': 'Preferred date must be in the future'}
        
        return {'valid': True}
    
    async def _update_lead_status(self, lead_id: str, status: str) -> None:
        """Update lead status"""
        try:
            await self.db.leads.update_one(
                {'_id': lead_id},
                {'$set': {
                    'status': status,
                    'last_updated': datetime.utcnow()
                }}
            )
        except Exception as e:
            logger.error(f"Error updating lead status: {e}")
    
    async def _send_confirmation(self, booking: Dict) -> None:
        """Send test drive confirmation"""
        try:
            lead = await self.db.leads.find_one({'_id': booking['lead_id']})
            vehicle = await self.db.vehicles.find_one({'_id': booking['vehicle_id']})
            
            if lead and lead.get('email'):
                subject = "Test Drive Booking Confirmation"
                
                body = f"""
Dear {lead.get('name', 'Customer')},

Thank you for booking a test drive! Here are your booking details:

Vehicle: {vehicle.get('make', '')} {vehicle.get('model', '')} {vehicle.get('year', '')}
Date: {booking['preferred_date'].strftime('%Y-%m-%d') if isinstance(booking['preferred_date'], datetime) else booking['preferred_date']}
Time: {booking['preferred_time']}
Location: {booking['location']}
Booking ID: {booking['booking_id']}

Our team will contact you within 24 hours to confirm your appointment.

We look forward to seeing you!

Best regards,
The Dealership Team
"""
                
                await self._send_email(lead['email'], subject, body)
                
        except Exception as e:
            logger.error(f"Error sending confirmation: {e}")
    
    async def _send_email(self, to_email: str, subject: str, body: str) -> None:
        """Send email notification"""
        # In production, integrate with email service
        logger.info(f"Would send email to {to_email}: {subject}")
        await asyncio.sleep(0.1)
    
    async def _start_follow_up_sequence(self, booking_id: str) -> None:
        """Start automated follow-up sequence"""
        try:
            # Wait for initial confirmation period
            await asyncio.sleep(86400)  # 24 hours
            
            booking = await self.db.test_drive_bookings.find_one({'booking_id': booking_id})
            if not booking or booking['status'] != 'pending':
                return
            
            # Send follow-up reminder
            await self._send_follow_up_reminder(booking)
            
            # Update follow-up count
            await self.db.test_drive_bookings.update_one(
                {'booking_id': booking_id},
                {'$inc': {'follow_up_attempts': 1}}
            )
            
        except Exception as e:
            logger.error(f"Error in follow-up sequence: {e}")
    
    async def _send_follow_up_reminder(self, booking: Dict) -> None:
        """Send follow-up reminder"""
        try:
            lead = await self.db.leads.find_one({'_id': booking['lead_id']})
            vehicle = await self.db.vehicles.find_one({'_id': booking['vehicle_id']})
            
            if lead and lead.get('email'):
                subject = "Follow-up: Test Drive Confirmation"
                
                body = f"""
Dear {lead.get('name', 'Customer')},

We're following up on your test drive booking for the {vehicle.get('make', '')} {vehicle.get('model', '')}.

Booking ID: {booking['booking_id']}
Preferred Date: {booking['preferred_date']}

Our team has been trying to reach you to confirm your appointment. Please:

1. Reply to this email to confirm your availability
2. Call us at [Dealership Phone Number]
3. Or visit our website to reschedule

We want to ensure you get the best test drive experience!

Best regards,
The Dealership Team
"""
                
                await self._send_email(lead['email'], subject, body)
                
        except Exception as e:
            logger.error(f"Error sending follow-up reminder: {e}")
    
    async def confirm_test_drive(self, booking_id: str, confirmed_date: datetime, 
                               confirmed_time: str, salesperson_id: str) -> Dict:
        """Confirm test drive appointment"""
        try:
            booking = await self.db.test_drive_bookings.find_one({'booking_id': booking_id})
            if not booking:
                return {'success': False, 'error': 'Booking not found'}
            
            # Update booking status
            await self.db.test_drive_bookings.update_one(
                {'booking_id': booking_id},
                {'$set': {
                    'status': 'confirmed',
                    'confirmed_date': confirmed_date,
                    'confirmed_time': confirmed_time,
                    'salesperson_id': salesperson_id,
                    'confirmed_at': datetime.utcnow(),
                    'updated_at': datetime.utcnow()
                }}
            )
            
            # Update lead status
            await self._update_lead_status(booking['lead_id'], 'test_drive_confirmed')
            
            # Send confirmation to customer
            await self._send_confirmation_notification(booking_id, confirmed_date, confirmed_time)
            
            return {
                'success': True,
                'message': 'Test drive confirmed successfully'
            }
            
        except Exception as e:
            return {'success': False, 'error': str(e)}
    
    async def _send_confirmation_notification(self, booking_id: str, confirmed_date: datetime, 
                                            confirmed_time: str) -> None:
        """Send final confirmation notification"""
        try:
            booking = await self.db.test_drive_bookings.find_one({'booking_id': booking_id})
            lead = await self.db.leads.find_one({'_id': booking['lead_id']})
            vehicle = await self.db.vehicles.find_one({'_id': booking['vehicle_id']})
            
            if lead and lead.get('email'):
                subject = "Test Drive Confirmed!"
                
                body = f"""
Dear {lead.get('name', 'Customer')},

Great news! Your test drive has been confirmed:

Vehicle: {vehicle.get('make', '')} {vehicle.get('model', '')} {vehicle.get('year', '')}
Date: {confirmed_date.strftime('%Y-%m-%d')}
Time: {confirmed_time}
Location: {booking['location']}

Please arrive 15 minutes early and bring your driver's license.

We look forward to helping you experience this amazing vehicle!

Best regards,
The Dealership Team
"""
                
                await self._send_email(lead['email'], subject, body)
                
        except Exception as e:
            logger.error(f"Error sending confirmation notification: {e}")
    
    async def complete_test_drive(self, booking_id: str, feedback: Dict) -> Dict:
        """Mark test drive as completed and record feedback"""
        try:
            booking = await self.db.test_drive_bookings.find_one({'booking_id': booking_id})
            if not booking:
                return {'success': False, 'error': 'Booking not found'}
            
            # Update booking status
            await self.db.test_drive_bookings.update_one(
                {'booking_id': booking_id},
                {'$set': {
                    'status': 'completed',
                    'completed_at': datetime.utcnow(),
                    'feedback': feedback,
                    'updated_at': datetime.utcnow(),
                    'conversion_status': 'needs_follow_up'
                }}
            )
            
            # Update lead status
            await self._update_lead_status(booking['lead_id'], 'test_drive_completed')
            
            # Start post-test-drive nurturing
            asyncio.create_task(self._start_post_test_drive_nurturing(booking_id))
            
            return {
                'success': True,
                'message': 'Test drive marked as completed'
            }
            
        except Exception as e:
            return {'success': False, 'error': str(e)}
    
    async def _start_post_test_drive_nurturing(self, booking_id: str) -> None:
        """Start post-test-drive nurturing sequence"""
        try:
            # Wait 24 hours after test drive completion
            await asyncio.sleep(86400)
            
            booking = await self.db.test_drive_bookings.find_one({'booking_id': booking_id})
            if not booking or booking['conversion_status'] != 'needs_follow_up':
                return
            
            # Send follow-up email
            await self._send_post_test_drive_follow_up(booking)
            
        except Exception as e:
            logger.error(f"Error in post-test-drive nurturing: {e}")
    
    async def _send_post_test_drive_follow_up(self, booking: Dict) -> None:
        """Send post-test-drive follow-up"""
        try:
            lead = await self.db.leads.find_one({'_id': booking['lead_id']})
            vehicle = await self.db.vehicles.find_one({'_id': booking['vehicle_id']})
            
            if lead and lead.get('email'):
                subject = "How was your test drive?"
                
                body = f"""
Dear {lead.get('name', 'Customer')},

We hope you enjoyed test driving the {vehicle.get('make', '')} {vehicle.get('model', '')}!

We'd love to hear your thoughts and answer any questions you may have:

• What did you think of the vehicle's performance?
• Were there any features that stood out to you?
• Do you have any questions about pricing or availability?

Our team is ready to help you make the right decision. Reply to this email or call us at [Phone Number].

Best regards,
The Dealership Team
"""
                
                await self._send_email(lead['email'], subject, body)
                
        except Exception as e:
            logger.error(f"Error sending post-test-drive follow-up: {e}")
    
    async def cancel_test_drive(self, booking_id: str, reason: str) -> Dict:
        """Cancel test drive booking"""
        try:
            booking = await self.db.test_drive_bookings.find_one({'booking_id': booking_id})
            if not booking:
                return {'success': False, 'error': 'Booking not found'}
            
            # Update booking status
            await self.db.test_drive_bookings.update_one(
                {'booking_id': booking_id},
                {'$set': {
                    'status': 'cancelled',
                    'cancelled_at': datetime.utcnow(),
                    'cancellation_reason': reason,
                    'updated_at': datetime.utcnow()
                }}
            )
            
            # Update lead status
            await self._update_lead_status(booking['lead_id'], 'test_drive_cancelled')
            
            # Send cancellation notification
            await self._send_cancellation_notification(booking, reason)
            
            return {
                'success': True,
                'message': 'Test drive cancelled successfully'
            }
            
        except Exception as e:
            return {'success': False, 'error': str(e)}
    
    async def _send_cancellation_notification(self, booking: Dict, reason: str) -> None:
        """Send cancellation notification"""
        try:
            lead = await self.db.leads.find_one({'_id': booking['lead_id']})
            
            if lead and lead.get('email'):
                subject = "Test Drive Cancellation"
                
                body = f"""
Dear {lead.get('name', 'Customer')},

Your test drive booking has been cancelled as requested.

Booking ID: {booking['booking_id']}
Reason: {reason}

If this was a mistake or you'd like to reschedule, please contact us.

We hope to help you find your perfect vehicle soon!

Best regards,
The Dealership Team
"""
                
                await self._send_email(lead['email'], subject, body)
                
        except Exception as e:
            logger.error(f"Error sending cancellation notification: {e}")
    
    async def get_test_drive_stats(self) -> Dict:
        """Get test drive statistics"""
        try:
            total_bookings = await self.db.test_drive_bookings.count_documents({})
            completed = await self.db.test_drive_bookings.count_documents({'status': 'completed'})
            confirmed = await self.db.test_drive_bookings.count_documents({'status': 'confirmed'})
            pending = await self.db.test_drive_bookings.count_documents({'status': 'pending'})
            cancelled = await self.db.test_drive_bookings.count_documents({'status': 'cancelled'})
            
            conversion_rate = (completed / total_bookings * 100) if total_bookings > 0 else 0
            
            return {
                'success': True,
                'stats': {
                    'total_bookings': total_bookings,
                    'completed': completed,
                    'confirmed': confirmed,
                    'pending': pending,
                    'cancelled': cancelled,
                    'conversion_rate': round(conversion_rate, 2),
                    'completion_rate': round((completed + confirmed) / total_bookings * 100, 2) if total_bookings > 0 else 0
                }
            }
            
        except Exception as e:
            return {'success': False, 'error': str(e)}
    
    async def get_upcoming_test_drives(self, days: int = 7) -> Dict:
        """Get upcoming test drives"""
        try:
            start_date = datetime.utcnow()
            end_date = start_date + timedelta(days=days)
            
            upcoming = await self.db.test_drive_bookings.find({
                'status': 'confirmed',
                'confirmed_date': {
                    '$gte': start_date,
                    '$lte': end_date
                }
            }).sort('confirmed_date', 1).to_list()
            
            return {
                'success': True,
                'upcoming_test_drives': upcoming,
                'count': len(upcoming),
                'time_period': {
                    'start': start_date,
                    'end': end_date
                }
            }
            
        except Exception as e:
            return {'success': False, 'error': str(e)}
    
    async def close_session(self):
        """Close HTTP session"""
        if self.session:
            await self.session.close()
            self.session = None


# Background task for test drive management
async def run_test_drive_management(db: AsyncIOMotorCollection):
    """Run test drive management as background task"""
    test_drive_manager = TestDriveBooking(db)
    
    try:
        while True:
            # Check for pending bookings that need follow-up
            pending_bookings = await db.test_drive_bookings.find({
                'status': 'pending',
                'created_at': {
                    '$lte': datetime.utcnow() - timedelta(hours=24)
                },
                'follow_up_attempts': {'$lt': 3}  # Max 3 follow-ups
            }).to_list()
            
            for booking in pending_bookings:
                await test_drive_manager._send_follow_up_reminder(booking)
                await db.test_drive_bookings.update_one(
                    {'booking_id': booking['booking_id']},
                    {'$inc': {'follow_up_attempts': 1}}
                )
            
            # Check for completed test drives that need post-follow-up
            completed_bookings = await db.test_drive_bookings.find({
                'status': 'completed',
                'completed_at': {
                    '$lte': datetime.utcnow() - timedelta(hours=24)
                },
                'conversion_status': 'needs_follow_up'
            }).to_list()
            
            for booking in completed_bookings:
                await test_drive_manager._send_post_test_drive_follow_up(booking)
                await db.test_drive_bookings.update_one(
                    {'booking_id': booking['booking_id']},
                    {'$set': {'conversion_status': 'follow_up_sent'}}
                )
            
            # Wait before next cycle
            await asyncio.sleep(21600)  # 6 hours
            
    except Exception as e:
        logger.error(f"Test drive management task failed: {e}")
    finally:
        await test_drive_manager.close_session()