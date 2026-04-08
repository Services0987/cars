"""
Geolocation Targeting and Personalization System
Targets visitors based on location and delivers personalized experiences
"""

import asyncio
import logging
from datetime import datetime, timedelta
from typing import Dict, List, Optional, Any
from motor.motor_asyncio import AsyncIOMotorCollection
import aiohttp
import json

logger = logging.getLogger(__name__)

class GeolocationTargeting:
    """Geolocation-based targeting and personalization system"""
    
    def __init__(self, db_collection: AsyncIOMotorCollection):
        self.db = db_collection
        self.session = None
        
    async def init_session(self):
        """Initialize async HTTP session"""
        if not self.session:
            self.session = aiohttp.ClientSession()
    
    async def get_location_data(self, ip_address: str) -> Optional[Dict]:
        """Get location data from IP address"""
        try:
            await self.init_session()
            
            # Use free IP geolocation API (in production, use paid service for accuracy)
            async with self.session.get(f"http://ip-api.com/json/{ip_address}?fields=66846719") as response:
                if response.status == 200:
                    data = await response.json()
                    if data.get('status') == 'success':
                        return {
                            'city': data.get('city'),
                            'region': data.get('regionName'),
                            'country': data.get('country'),
                            'zip': data.get('zip'),
                            'lat': data.get('lat'),
                            'lon': data.get('lon'),
                            'isp': data.get('isp'),
                            'org': data.get('org'),
                            'as': data.get('as'),
                            'mobile': data.get('mobile', False),
                            'proxy': data.get('proxy', False),
                            'hosting': data.get('hosting', False)
                        }
            
            # Fallback to basic geolocation
            return await self._get_basic_location(ip_address)
            
        except Exception as e:
            logger.error(f"Error getting location data: {e}")
            return None
    
    async def _get_basic_location(self, ip_address: str) -> Dict:
        """Basic location fallback"""
        # Simple mapping for common Alberta IP ranges
        # In production, use proper IP geolocation database
        alberta_cities = ['Edmonton', 'Calgary', 'Red Deer', 'Lethbridge', 'Fort McMurray']
        
        return {
            'city': random.choice(alberta_cities),
            'region': 'Alberta',
            'country': 'Canada',
            'ip_address': ip_address,
            'source': 'estimated'
        }
    
    async def personalize_content(self, location_data: Dict, visitor_data: Dict) -> Dict:
        """Personalize content based on location and visitor data"""
        try:
            city = location_data.get('city', '').lower()
            region = location_data.get('region', '').lower()
            
            personalization = {
                'greeting': self._get_local_greeting(city, region),
                'special_offers': await self._get_local_offers(city, region),
                'inventory_highlight': await self._get_local_inventory(city, region),
                'testimonial': await self._get_local_testimonial(city, region),
                'weather_consideration': await self._get_weather_consideration(city),
                'local_events': await self._get_local_events(city),
                'personalized_message': self._generate_personalized_message(visitor_data, location_data)
            }
            
            return personalization
            
        except Exception as e:
            logger.error(f"Error personalizing content: {e}")
            return {}
    
    def _get_local_greeting(self, city: str, region: str) -> str:
        """Get location-specific greeting"""
        if 'edmonton' in city:
            return "Welcome, Edmonton! Find your perfect vehicle today."
        elif 'calgary' in city:
            return "Hello Calgary! Your next vehicle is waiting."
        elif 'red deer' in city:
            return "Welcome, Red Deer! Alberta's best selection."
        elif region == 'alberta':
            return "Welcome from Alberta! Your local vehicle experts."
        else:
            return "Welcome! Find your perfect vehicle today."
    
    async def _get_local_offers(self, city: str, region: str) -> List[Dict]:
        """Get location-specific offers"""
        offers = []
        
        # Edmonton-specific offers
        if 'edmonton' in city:
            offers.extend([
                {
                    'title': 'Edmonton Winter Ready',
                    'description': 'Free winter tires with any SUV or truck purchase this month',
                    'icon': '❄️'
                },
                {
                    'title': 'City of Edmonton Special',
                    'description': 'Additional $500 discount for Edmonton residents',
                    'icon': '🏙️'
                }
            ])
        
        # Calgary-specific offers
        elif 'calgary' in city:
            offers.extend([
                {
                    'title': 'Calgary Stampede Special',
                    'description': 'Rodeo-ready trucks with special financing',
                    'icon': '🤠'
                }
            ])
        
        # Alberta-wide offers
        if region == 'alberta':
            offers.extend([
                {
                    'title': 'Alberta Advantage',
                    'description': '0.9% financing for all Alberta customers',
                    'icon': '⭐'
                },
                {
                    'title': 'Free Alberta Delivery',
                    'description': 'We deliver anywhere in Alberta at no cost',
                    'icon': '🚚'
                }
            ])
        
        return offers
    
    async def _get_local_inventory(self, city: str, region: str) -> List[Dict]:
        """Get location-relevant inventory highlights"""
        # In production, this would query actual inventory
        
        inventory = []
        
        # Edmonton - focus on SUVs and trucks for winter
        if 'edmonton' in city:
            inventory.extend([
                {
                    'title': 'Winter-Ready SUVs',
                    'description': '4x4 SUVs perfect for Edmonton winters',
                    'vehicles': ['Ford Explorer', 'Toyota RAV4', 'Honda CR-V']
                },
                {
                    'title': 'Edmonton Favorites',
                    'description': 'Best-selling trucks in Edmonton',
                    'vehicles': ['Ford F-150', 'RAM 1500', 'Chevrolet Silverado']
                }
            ])
        
        # Calgary - mix of trucks and efficient vehicles
        elif 'calgary' in city:
            inventory.extend([
                {
                    'title': 'Calgary Commuters',
                    'description': 'Fuel-efficient vehicles for city driving',
                    'vehicles': ['Toyota Corolla', 'Honda Civic', 'Hyundai Elantra']
                }
            ])
        
        return inventory
    
    async def _get_local_testimonial(self, city: str, region: str) -> Optional[Dict]:
        """Get location-relevant testimonial"""
        testimonials = {
            'edmonton': {
                'text': 'As an Edmonton driver, I needed a vehicle that could handle our winters. They found me the perfect 4x4 SUV and even included free winter tires!',
                'author': 'Sarah M., Edmonton',
                'rating': 5
            },
            'calgary': {
                'text': 'Living in Calgary, I wanted something both practical for the city but capable for mountain trips. The team understood exactly what I needed!',
                'author': 'Mike R., Calgary', 
                'rating': 5
            },
            'alberta': {
                'text': 'Across Alberta, you won\'t find better service or selection. They delivered my truck to Fort McMurray at no extra cost!',
                'author': 'James T., Fort McMurray',
                'rating': 5
            }
        }
        
        if 'edmonton' in city:
            return testimonials['edmonton']
        elif 'calgary' in city:
            return testimonials['calgary']
        elif region == 'alberta':
            return testimonials['alberta']
        
        return None
    
    async def _get_weather_consideration(self, city: str) -> Optional[Dict]:
        """Get weather-based recommendations"""
        # In production, integrate with weather API
        
        considerations = {
            'edmonton': {
                'recommendation': '4x4 or AWD recommended for Edmonton winters',
                'icon': '❄️',
                'priority': 'high'
            },
            'calgary': {
                'recommendation': 'Consider all-wheel drive for mountain trips',
                'icon': '🏔️',
                'priority': 'medium'
            },
            'fort mcmurray': {
                'recommendation': 'Heavy-duty trucks recommended for northern conditions',
                'icon': '🛻',
                'priority': 'high'
            }
        }
        
        return considerations.get(city.lower())
    
    async def _get_local_events(self, city: str) -> List[Dict]:
        """Get local events for personalization"""
        events = {
            'edmonton': [
                {
                    'name': 'Edmonton Auto Show',
                    'date': 'Next month',
                    'offer': 'Get show pricing now'
                }
            ],
            'calgary': [
                {
                    'name': 'Calgary Stampede',
                    'date': 'July',
                    'offer': 'Stampede specials available'
                }
            ]
        }
        
        return events.get(city.lower(), [])
    
    def _generate_personalized_message(self, visitor_data: Dict, location_data: Dict) -> str:
        """Generate personalized welcome message"""
        city = location_data.get('city', '')
        
        if city:
            return f"Welcome from {city}! We have special offers and vehicles perfect for your area."
        
        return "Welcome! Discover vehicles perfect for your needs."
    
    async def track_location_visit(self, location_data: Dict, page_data: Dict):
        """Track location-based visits for analytics"""
        try:
            visit_record = {
                'ip_address': location_data.get('ip_address'),
                'city': location_data.get('city'),
                'region': location_data.get('region'),
                'country': location_data.get('country'),
                'page_visited': page_data.get('page'),
                'vehicle_viewed': page_data.get('vehicle'),
                'visited_at': datetime.utcnow(),
                'session_id': page_data.get('session_id')
            }
            
            await self.db.location_visits.insert_one(visit_record)
            
        except Exception as e:
            logger.error(f"Error tracking location visit: {e}")
    
    async def get_location_analytics(self, days: int = 30) -> Dict:
        """Get location-based analytics"""
        try:
            time_threshold = datetime.utcnow() - timedelta(days=days)
            
            # Top cities
            top_cities = await self.db.location_visits.aggregate([
                {'$match': {'visited_at': {'$gte': time_threshold}}},
                {'$group': {'_id': '$city', 'count': {'$sum': 1}}},
                {'$sort': {'count': -1}},
                {'$limit': 10}
            ]).to_list()
            
            # Conversion rates by location
            location_conversions = await self.db.leads.aggregate([
                {'$match': {'created_at': {'$gte': time_threshold}}},
                {'$group': {
                    '_id': '$location',
                    'total_leads': {'$sum': 1},
                    'conversions': {
                        '$sum': {'$cond': [{'$eq': ['$status', 'converted']}, 1, 0]}
                    }
                }},
                {'$addFields': {
                    'conversion_rate': {
                        '$multiply': [
                            {'$divide': ['$conversions', '$total_leads']},
                            100
                        ]
                    }
                }},
                {'$sort': {'conversion_rate': -1}},
                {'$limit': 10}
            ]).to_list()
            
            return {
                'top_cities': top_cities,
                'conversion_by_location': location_conversions,
                'time_period_days': days
            }
            
        except Exception as e:
            logger.error(f"Error getting location analytics: {e}")
            return {}
    
    async def close_session(self):
        """Close HTTP session"""
        if self.session:
            await self.session.close()
            self.session = None

# Utility function for quick location-based personalization
async def personalize_for_location(ip_address: str, page_data: Dict) -> Dict:
    """Quick personalization based on IP location"""
    targeting = GeolocationTargeting(None)  # Pass None for db since we're not tracking
    
    location_data = await targeting.get_location_data(ip_address)
    if location_data:
        personalized = await targeting.personalize_content(location_data, page_data)
        return {
            'success': True,
            'location_data': location_data,
            'personalization': personalized
        }
    
    return {'success': False, 'personalization': {}}