"""
Advanced Visitor Analytics and Tracking System
Captures detailed behavioral data for lead generation optimization
"""

import asyncio
import json
import logging
from datetime import datetime, timedelta
from typing import Dict, List, Optional, Any
from urllib.parse import urlparse, parse_qs
import re
from motor.motor_asyncio import AsyncIOMotorCollection

logger = logging.getLogger(__name__)

class AdvancedVisitorAnalytics:
    """Advanced visitor tracking and behavioral analytics"""
    
    def __init__(self, db_collection: AsyncIOMotorCollection):
        self.db = db_collection
    
    async def track_visitor_event(self, event_data: Dict) -> Dict:
        """Track detailed visitor events with behavioral analysis"""
        try:
            # Extract and enrich event data
            enriched_data = self._enrich_event_data(event_data)
            
            # Calculate engagement metrics
            engagement_metrics = await self._calculate_engagement_metrics(enriched_data)
            
            # Determine intent score
            intent_score = await self._calculate_intent_score(enriched_data, engagement_metrics)
            
            # Prepare final document
            visitor_doc = {
                **enriched_data,
                **engagement_metrics,
                'intent_score': intent_score,
                'lead_priority': self._determine_lead_priority(intent_score),
                'tracked_at': datetime.utcnow(),
                'processed': False
            }
            
            # Store in database
            result = await self.db.visitor_events.insert_one(visitor_doc)
            
            # Update visitor profile
            await self._update_visitor_profile(visitor_doc)
            
            logger.info(f"Tracked visitor event: {visitor_doc['session_id']} - Score: {intent_score}")
            return visitor_doc
            
        except Exception as e:
            logger.error(f"Error tracking visitor event: {e}")
            return {}
    
    def _enrich_event_data(self, event_data: Dict) -> Dict:
        """Enrich raw event data with additional insights"""
        enriched = event_data.copy()
        
        # Extract UTM parameters
        if 'page_url' in enriched:
            utm_params = self._extract_utm_params(enriched['page_url'])
            enriched.update(utm_params)
        
        # Determine device type
        user_agent = enriched.get('user_agent', '').lower()
        enriched['device_type'] = self._determine_device_type(user_agent)
        
        # Extract location insights from IP (simplified)
        enriched['location_insights'] = self._extract_location_insights(enriched.get('ip_address'))
        
        # Determine traffic source
        enriched['traffic_source'] = self._determine_traffic_source(enriched)
        
        # Extract search keywords
        if 'page_url' in enriched and 'google' in enriched['page_url']:
            keywords = self._extract_search_keywords(enriched['page_url'])
            if keywords:
                enriched['search_keywords'] = keywords
        
        return enriched
    
    def _extract_utm_params(self, url: str) -> Dict:
        """Extract UTM parameters from URL"""
        try:
            parsed = urlparse(url)
            query_params = parse_qs(parsed.query)
            
            utm_params = {}
            for key in ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content']:
                if key in query_params:
                    utm_params[key] = query_params[key][0]
            
            return utm_params
        except:
            return {}
    
    def _determine_device_type(self, user_agent: str) -> str:
        """Determine device type from user agent"""
        if not user_agent:
            return 'unknown'
        
        if 'mobile' in user_agent or 'android' in user_agent or 'iphone' in user_agent:
            return 'mobile'
        elif 'tablet' in user_agent or 'ipad' in user_agent:
            return 'tablet'
        elif 'windows' in user_agent or 'macintosh' in user_agent or 'linux' in user_agent:
            return 'desktop'
        else:
            return 'unknown'
    
    def _extract_location_insights(self, ip_address: Optional[str]) -> Dict:
        """Extract location insights from IP (simplified version)"""
        if not ip_address:
            return {'city': 'unknown', 'region': 'unknown', 'country': 'unknown'}
        
        # In production, you would use a proper IP geolocation service
        # This is a simplified version for demonstration
        return {
            'city': 'Edmonton',  # Default for demo
            'region': 'Alberta',
            'country': 'Canada',
            'ip_detected': bool(ip_address)
        }
    
    def _determine_traffic_source(self, event_data: Dict) -> str:
        """Determine traffic source"""
        if 'utm_source' in event_data:
            return f"utm_{event_data['utm_source']}"
        
        referrer = event_data.get('referrer', '')
        if 'google' in referrer:
            return 'organic_search'
        elif 'facebook' in referrer:
            return 'social_facebook'
        elif 'instagram' in referrer:
            return 'social_instagram'
        elif 'bing' in referrer or 'yahoo' in referrer:
            return 'organic_search_other'
        elif referrer:
            return 'referral'
        else:
            return 'direct'
    
    def _extract_search_keywords(self, url: str) -> Optional[List[str]]:
        """Extract search keywords from Google referrer"""
        try:
            parsed = urlparse(url)
            query_params = parse_qs(parsed.query)
            
            if 'q' in query_params:
                keywords = query_params['q'][0].split()
                return [kw.lower() for kw in keywords if len(kw) > 2][:5]  # Top 5 keywords
            
        except:
            pass
        return None
    
    async def _calculate_engagement_metrics(self, event_data: Dict) -> Dict:
        """Calculate engagement metrics based on session history"""
        session_id = event_data.get('session_id')
        if not session_id:
            return {}
        
        try:
            # Get session history
            session_events = await self.db.visitor_events.find({
                'session_id': session_id
            }).sort('timestamp', 1).to_list(length=50)
            
            if not session_events:
                return {
                    'page_views': 1,
                    'session_duration': 0,
                    'pages_per_session': 1,
                    'returning_visitor': False,
                    'engagement_level': 'low'
                }
            
            # Calculate metrics
            page_views = len(session_events) + 1
            
            # Calculate session duration
            first_event = session_events[0]
            time_diff = (datetime.utcnow() - first_event.get('timestamp', datetime.utcnow())).total_seconds()
            
            # Check if returning visitor
            visitor_id = event_data.get('visitor_id')
            previous_visits = 0
            if visitor_id:
                previous_visits = await self.db.visitor_events.count_documents({
                    'visitor_id': visitor_id,
                    'session_id': {'$ne': session_id}
                })
            
            # Determine engagement level
            engagement_level = 'low'
            if page_views > 5:
                engagement_level = 'high'
            elif page_views > 2:
                engagement_level = 'medium'
            
            return {
                'page_views': page_views,
                'session_duration': time_diff,
                'pages_per_session': page_views,
                'returning_visitor': previous_visits > 0,
                'previous_visits': previous_visits,
                'engagement_level': engagement_level
            }
            
        except Exception as e:
            logger.error(f"Error calculating engagement metrics: {e}")
            return {}
    
    async def _calculate_intent_score(self, event_data: Dict, engagement_metrics: Dict) -> float:
        """Calculate purchase intent score (0-100)"""
        score = 0.0
        
        try:
            # Base score from engagement
            score += engagement_metrics.get('page_views', 0) * 2
            score += engagement_metrics.get('session_duration', 0) / 60  # 1 point per minute
            
            # Boost for returning visitors
            if engagement_metrics.get('returning_visitor'):
                score += 15
            
            # Page-specific boosts
            page_path = event_data.get('page_path', '')
            if 'vehicle' in page_path and 'detail' in page_path:
                score += 25  # Viewing vehicle details
            elif 'financing' in page_path:
                score += 20   # Financing page
            elif 'trade-in' in page_path:
                score += 18   # Trade-in page
            elif 'contact' in page_path:
                score += 15   # Contact page
            
            # Time-based scoring (higher during business hours)
            now = datetime.utcnow()
            if 9 <= now.hour <= 17:  # 9 AM - 5 PM
                score += 10
            
            # Device type scoring
            device_type = event_data.get('device_type')
            if device_type == 'desktop':
                score += 8  # Desktop users often more serious
            
            # Cap score at 100
            score = min(score, 100)
            score = max(score, 0)
            
        except Exception as e:
            logger.error(f"Error calculating intent score: {e}")
            score = 0
        
        return round(score, 1)
    
    def _determine_lead_priority(self, intent_score: float) -> str:
        """Determine lead priority based on intent score"""
        if intent_score >= 80:
            return 'hot'
        elif intent_score >= 50:
            return 'warm'
        elif intent_score >= 20:
            return 'cool'
        else:
            return 'cold'
    
    async def _update_visitor_profile(self, event_data: Dict):
        """Update or create visitor profile"""
        try:
            visitor_id = event_data.get('visitor_id')
            if not visitor_id:
                return
            
            # Update visitor profile with latest activity
            await self.db.visitor_profiles.update_one(
                {'visitor_id': visitor_id},
                {
                    '$set': {
                        'last_activity': datetime.utcnow(),
                        'last_page': event_data.get('page_path'),
                        'device_type': event_data.get('device_type'),
                        'location': event_data.get('location_insights', {})
                    },
                    '$inc': {'total_visits': 1},
                    '$addToSet': {
                        'sessions': event_data.get('session_id'),
                        'pages_visited': event_data.get('page_path')
                    }
                },
                upsert=True
            )
            
        except Exception as e:
            logger.error(f"Error updating visitor profile: {e}")
    
    async def get_high_intent_visitors(self, min_score: float = 50.0) -> List[Dict]:
        """Get visitors with high purchase intent"""
        try:
            # Find visitors with high intent scores from recent events
            high_intent_events = await self.db.visitor_events.find({
                'intent_score': {'$gte': min_score},
                'tracked_at': {'$gte': datetime.utcnow() - timedelta(hours=24)}
            }).sort('intent_score', -1).to_list(length=50)
            
            return high_intent_events
            
        except Exception as e:
            logger.error(f"Error getting high intent visitors: {e}")
            return []
    
    async def get_abandoned_visitors(self, hours: int = 24) -> List[Dict]:
        """Get visitors who showed intent but didn't convert"""
        try:
            # Find visitors with medium+ intent but no conversion
            abandoned_visitors = await self.db.visitor_events.aggregate([
                {
                    '$match': {
                        'intent_score': {'$gte': 30},
                        'tracked_at': {'$gte': datetime.utcnow() - timedelta(hours=hours)},
                        'converted': {'$ne': True}
                    }
                },
                {
                    '$group': {
                        '_id': '$visitor_id',
                        'max_score': {'$max': '$intent_score'},
                        'last_activity': {'$max': '$tracked_at'},
                        'pages_visited': {'$addToSet': '$page_path'},
                        'session_count': {'$sum': 1}
                    }
                },
                {'$sort': {'max_score': -1}},
                {'$limit': 50}
            ]).to_list()
            
            return abandoned_visitors
            
        except Exception as e:
            logger.error(f"Error getting abandoned visitors: {e}")
            return []

# Real-time analytics dashboard data
async def get_analytics_dashboard_data(db: AsyncIOMotorCollection, hours: int = 24) -> Dict:
    """Get data for analytics dashboard"""
    try:
        time_threshold = datetime.utcnow() - timedelta(hours=hours)
        
        # Get total visitors
        total_visitors = await db.visitor_events.count_documents({
            'tracked_at': {'$gte': time_threshold}
        })
        
        # Get high intent visitors
        high_intent_count = await db.visitor_events.count_documents({
            'tracked_at': {'$gte': time_threshold},
            'intent_score': {'$gte': 50}
        })
        
        # Get traffic sources
        traffic_sources = await db.visitor_events.aggregate([
            {'$match': {'tracked_at': {'$gte': time_threshold}}},
            {'$group': {'_id': '$traffic_source', 'count': {'$sum': 1}}},
            {'$sort': {'count': -1}},
            {'$limit': 10}
        ]).to_list()
        
        # Get device breakdown
        device_breakdown = await db.visitor_events.aggregate([
            {'$match': {'tracked_at': {'$gte': time_threshold}}},
            {'$group': {'_id': '$device_type', 'count': {'$sum': 1}}},
            {'$sort': {'count': -1}}
        ]).to_list()
        
        # Get intent score distribution
        intent_distribution = await db.visitor_events.aggregate([
            {'$match': {'tracked_at': {'$gte': time_threshold}}},
            {
                '$bucket': {
                    'groupBy': '$intent_score',
                    'boundaries': [0, 20, 50, 80, 101],
                    'default': 'other',
                    'output': {
                        'count': {'$sum': 1},
                        'avg_score': {'$avg': '$intent_score'}
                    }
                }
            }
        ]).to_list()
        
        return {
            'total_visitors': total_visitors,
            'high_intent_count': high_intent_count,
            'conversion_rate': round((high_intent_count / total_visitors * 100), 2) if total_visitors > 0 else 0,
            'traffic_sources': traffic_sources,
            'device_breakdown': device_breakdown,
            'intent_distribution': intent_distribution,
            'time_period_hours': hours
        }
        
    except Exception as e:
        logger.error(f"Error getting analytics dashboard data: {e}")
        return {}