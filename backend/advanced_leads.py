"""
Advanced Lead Generation System for Vehicle Dealerships
This module implements professional-grade lead generation strategies used by top dealerships.
"""

import asyncio
import json
import logging
from typing import Dict, List, Optional, Any
from datetime import datetime, timedelta
import aiohttp
from bs4 import BeautifulSoup
import re
from urllib.parse import urlparse, parse_qs
from motor.motor_asyncio import AsyncIOMotorCollection

logger = logging.getLogger(__name__)

class AdvancedLeadGenerator:
    """Professional lead generation system with competitor intelligence"""
    
    def __init__(self, db_collection: AsyncIOMotorCollection):
        self.db = db_collection
        self.session = None
        
    async def init_session(self):
        """Initialize async HTTP session"""
        if not self.session:
            self.session = aiohttp.ClientSession(
                headers={
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
                    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
                    'Accept-Language': 'en-US,en;q=0.5',
                    'Accept-Encoding': 'gzip, deflate',
                    'DNT': '1',
                    'Connection': 'keep-alive',
                    'Upgrade-Insecure-Requests': '1',
                }
            )
    
    async def scrape_competitor_inventory(self, competitor_url: str) -> List[Dict]:
        """Scrape competitor inventory with advanced detection"""
        try:
            await self.init_session()
            
            # Common dealership platform patterns
            platform_patterns = [
                r'(vauto|dealercom|dealerinspire|dealeron|cdk|reynolds|dominion|elite|dealerpeak)',
                r'(inventory|vehicles|cars|trucks|suvs)',
            ]
            
            async with self.session.get(competitor_url) as response:
                if response.status != 200:
                    return []
                
                html = await response.text()
                soup = BeautifulSoup(html, 'html.parser')
                
                # Detect inventory management system
                inventory_system = self._detect_inventory_system(soup, competitor_url)
                
                # Extract vehicles based on detected system
                vehicles = []
                if 'vauto' in inventory_system.lower():
                    vehicles = await self._scrape_vauto(soup, competitor_url)
                elif 'dealer.com' in inventory_system.lower():
                    vehicles = await self._scrape_dealer_com(soup, competitor_url)
                else:
                    vehicles = await self._scrape_generic(soup, competitor_url)
                
                logger.info(f"Scraped {len(vehicles)} vehicles from {competitor_url}")
                return vehicles
                
        except Exception as e:
            logger.error(f"Error scraping {competitor_url}: {e}")
            return []
    
    def _detect_inventory_system(self, soup: BeautifulSoup, url: str) -> str:
        """Detect the inventory management system"""
        # Check meta tags
        meta_generator = soup.find('meta', {'name': 'generator'})
        if meta_generator:
            content = meta_generator.get('content', '').lower()
            if any(platform in content for platform in ['vauto', 'dealer.com', 'dealerinspire']):
                return content
        
        # Check scripts
        scripts = soup.find_all('script', {'src': True})
        for script in scripts:
            src = script.get('src', '').lower()
            if any(platform in src for platform in ['vauto', 'dealer.com', 'cdk']):
                return src
        
        # Check CSS links
        links = soup.find_all('link', {'href': True})
        for link in links:
            href = link.get('href', '').lower()
            if any(platform in href for platform in ['dealer', 'vauto']):
                return href
        
        return 'generic'
    
    async def _scrape_vauto(self, soup: BeautifulSoup, base_url: str) -> List[Dict]:
        """Scrape vAuto inventory systems"""
        vehicles = []
        
        # Look for vehicle listing elements
        listings = soup.find_all(['div', 'article'], class_=re.compile(r'(vehicle|inventory|listing)'))
        
        for listing in listings:
            try:
                vehicle = {
                    'source': base_url,
                    'scraped_at': datetime.utcnow(),
                    'system': 'vauto'
                }
                
                # Extract vehicle details
                title_elem = listing.find(['h2', 'h3', 'h4'], class_=re.compile(r'(title|name)'))
                if title_elem:
                    vehicle['title'] = title_elem.get_text(strip=True)
                
                price_elem = listing.find(class_=re.compile(r'price'))
                if price_elem:
                    price_text = price_elem.get_text(strip=True)
                    vehicle['price'] = self._extract_price(price_text)
                
                # Extract additional details
                details = {}
                detail_elems = listing.find_all(class_=re.compile(r'(detail|spec|feature)'))
                for elem in detail_elems:
                    text = elem.get_text(strip=True)
                    if 'km' in text.lower() and any(x in text for x in ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9']):
                        details['mileage'] = text
                    elif any(term in text.lower() for term in ['transmission', 'trans', 'auto', 'manual']):
                        details['transmission'] = text
                    elif any(term in text.lower() for term in ['engine', 'cyl', 'liter', 'l']):
                        details['engine'] = text
                
                vehicle['details'] = details
                vehicles.append(vehicle)
                
            except Exception as e:
                logger.warning(f"Error parsing vAuto listing: {e}")
                continue
        
        return vehicles
    
    async def _scrape_dealer_com(self, soup: BeautifulSoup, base_url: str) -> List[Dict]:
        """Scrape Dealer.com inventory"""
        # Similar implementation for dealer.com
        return await self._scrape_generic(soup, base_url)
    
    async def _scrape_generic(self, soup: BeautifulSoup, base_url: str) -> List[Dict]:
        """Generic scraping for unknown systems"""
        vehicles = []
        
        # Look for common vehicle listing patterns
        potential_listings = soup.find_all(['div', 'article', 'li'], class_=re.compile(r'(item|product|vehicle|car)'))
        
        for listing in potential_listings:
            try:
                # Check if this looks like a vehicle listing
                text = listing.get_text().lower()
                if not any(term in text for term in ['$', 'price', 'km', 'mile', 'transmission', 'engine']):
                    continue
                
                vehicle = {
                    'source': base_url,
                    'scraped_at': datetime.utcnow(),
                    'system': 'generic'
                }
                
                # Extract basic info
                title_elem = listing.find(['h2', 'h3', 'h4', 'h5', 'h6'])
                if title_elem:
                    vehicle['title'] = title_elem.get_text(strip=True)
                
                # Extract price
                price_pattern = r'\$\s*[0-9,]+'
                price_match = re.search(price_pattern, listing.get_text())
                if price_match:
                    vehicle['price'] = price_match.group(0)
                
                vehicles.append(vehicle)
                
            except Exception as e:
                continue
        
        return vehicles
    
    def _extract_price(self, text: str) -> Optional[float]:
        """Extract price from text"""
        try:
            # Remove non-numeric characters except decimal point
            clean_text = re.sub(r'[^0-9.]', '', text)
            if clean_text:
                return float(clean_text)
        except:
            pass
        return None
    
    async def monitor_competitor_pricing(self, competitor_urls: List[str]):
        """Continuously monitor competitor pricing"""
        while True:
            try:
                for url in competitor_urls:
                    vehicles = await self.scrape_competitor_inventory(url)
                    if vehicles:
                        # Store in database
                        await self.db.competitor_inventory.insert_many([
                            {**v, 'monitored_at': datetime.utcnow()}
                            for v in vehicles
                        ])
                        
                        # Analyze pricing trends
                        await self._analyze_pricing_trends(vehicles, url)
                
                # Sleep for 1 hour between monitoring cycles
                await asyncio.sleep(3600)
                
            except Exception as e:
                logger.error(f"Error in competitor monitoring: {e}")
                await asyncio.sleep(300)  # Wait 5 minutes on error
    
    async def _analyze_pricing_trends(self, vehicles: List[Dict], source: str):
        """Analyze competitor pricing trends"""
        try:
            # Group by vehicle type and calculate average prices
            price_by_type = {}
            for vehicle in vehicles:
                if 'price' in vehicle and isinstance(vehicle['price'], (int, float)):
                    title = vehicle.get('title', '').lower()
                    
                    # Categorize vehicle type
                    vehicle_type = 'other'
                    if any(term in title for term in ['f-150', 'silverado', 'ram', 'truck']):
                        vehicle_type = 'truck'
                    elif any(term in title for term in ['rav4', 'cr-v', 'escape', 'suv']):
                        vehicle_type = 'suv'
                    elif any(term in title for term in ['civic', 'corolla', 'camry', 'sedan']):
                        vehicle_type = 'sedan'
                    
                    if vehicle_type not in price_by_type:
                        price_by_type[vehicle_type] = []
                    price_by_type[vehicle_type].append(vehicle['price'])
            
            # Calculate averages and store analysis
            analysis = {
                'source': source,
                'analyzed_at': datetime.utcnow(),
                'vehicle_types': {}
            }
            
            for v_type, prices in price_by_type.items():
                if prices:
                    analysis['vehicle_types'][v_type] = {
                        'average_price': sum(prices) / len(prices),
                        'min_price': min(prices),
                        'max_price': max(prices),
                        'count': len(prices)
                    }
            
            await self.db.pricing_analysis.insert_one(analysis)
            
        except Exception as e:
            logger.error(f"Error in pricing analysis: {e}")
    
    async def generate_competitive_offers(self, vehicle_details: Dict) -> List[Dict]:
        """Generate competitive offers based on market analysis"""
        try:
            # Get recent pricing analysis
            recent_analysis = await self.db.pricing_analysis.find_one(
                {},
                sort=[('analyzed_at', -1)]
            )
            
            if not recent_analysis:
                return []
            
            # Determine vehicle type
            title = vehicle_details.get('title', '').lower()
            vehicle_type = 'other'
            if any(term in title for term in ['f-150', 'silverado', 'ram', 'truck']):
                vehicle_type = 'truck'
            elif any(term in title for term in ['rav4', 'cr-v', 'escape', 'suv']):
                vehicle_type = 'suv'
            elif any(term in title for term in ['civic', 'corolla', 'camry', 'sedan']):
                vehicle_type = 'sedan'
            
            # Get market average for this vehicle type
            market_data = recent_analysis['vehicle_types'].get(vehicle_type)
            if not market_data:
                return []
            
            # Generate competitive offers
            market_avg = market_data['average_price']
            offers = [
                {
                    'type': 'aggressive',
                    'discount': 2000,
                    'final_price': market_avg - 2000,
                    'message': f"${2000} below market average - limited time offer"
                },
                {
                    'type': 'competitive',
                    'discount': 1000,
                    'final_price': market_avg - 1000,
                    'message': f"${1000} below market - competitive pricing"
                },
                {
                    'type': 'standard',
                    'discount': 500,
                    'final_price': market_avg - 500,
                    'message': "Competitively priced with market trends"
                }
            ]
            
            return offers
            
        except Exception as e:
            logger.error(f"Error generating competitive offers: {e}")
            return []
    
    async def close_session(self):
        """Close HTTP session"""
        if self.session:
            await self.session.close()
            self.session = None

# Utility functions for lead enrichment
async def enrich_lead_with_competitor_data(lead: Dict, lead_generator: AdvancedLeadGenerator) -> Dict:
    """Enrich lead data with competitor intelligence"""
    try:
        # Get vehicle type from lead
        vehicle_interests = lead.get('vehicle_interests', [])
        if vehicle_interests:
            # Get competitive offers for this vehicle type
            offers = await lead_generator.generate_competitive_offers({
                'title': vehicle_interests[0] if vehicle_interests else ''
            })
            
            if offers:
                lead['competitive_offers'] = offers
                lead['market_analysis'] = {
                    'has_competitor_data': True,
                    'offer_count': len(offers),
                    'best_discount': max(offer['discount'] for offer in offers)
                }
        
        return lead
        
    except Exception as e:
        logger.error(f"Error enriching lead: {e}")
        return lead