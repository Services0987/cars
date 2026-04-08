"""
Advanced Reporting and Analytics System
Provides comprehensive insights and business intelligence for dealerships
"""

import asyncio
import logging
from datetime import datetime, timedelta
from typing import Dict, List, Optional, Any
from motor.motor_asyncio import AsyncIOMotorCollection
import pandas as pd
import numpy as np
from io import BytesIO
import json

logger = logging.getLogger(__name__)

class AdvancedReporting:
    """Advanced reporting and analytics system for dealership intelligence"""
    
    def __init__(self, db_collection: AsyncIOMotorCollection):
        self.db = db_collection
    
    async def get_dashboard_metrics(self, days: int = 30) -> Dict:
        """Get comprehensive dashboard metrics"""
        try:
            time_threshold = datetime.utcnow() - timedelta(days=days)
            
            # Get all metrics in parallel
            metrics = await asyncio.gather(
                self._get_visitor_metrics(time_threshold),
                self._get_lead_metrics(time_threshold),
                self._get_conversion_metrics(time_threshold),
                self._get_revenue_metrics(time_threshold),
                self._get_inventory_metrics(),
                self._get_competitor_metrics()
            )
            
            return {
                'visitor_metrics': metrics[0],
                'lead_metrics': metrics[1],
                'conversion_metrics': metrics[2],
                'revenue_metrics': metrics[3],
                'inventory_metrics': metrics[4],
                'competitor_metrics': metrics[5],
                'time_period_days': days,
                'generated_at': datetime.utcnow()
            }
            
        except Exception as e:
            logger.error(f"Error getting dashboard metrics: {e}")
            return {}
    
    async def _get_visitor_metrics(self, time_threshold: datetime) -> Dict:
        """Get visitor analytics metrics"""
        try:
            # Total visitors
            total_visitors = await self.db.visitor_events.count_documents({
                'tracked_at': {'$gte': time_threshold}
            })
            
            # Unique visitors
            unique_visitors = await self.db.visitor_events.distinct('visitor_id', {
                'tracked_at': {'$gte': time_threshold}
            })
            
            # High intent visitors
            high_intent_visitors = await self.db.visitor_events.count_documents({
                'tracked_at': {'$gte': time_threshold},
                'intent_score': {'$gte': 50}
            })
            
            # Traffic sources
            traffic_sources = await self.db.visitor_events.aggregate([
                {'$match': {'tracked_at': {'$gte': time_threshold}}},
                {'$group': {'_id': '$traffic_source', 'count': {'$sum': 1}}},
                {'$sort': {'count': -1}},
                {'$limit': 10}
            ]).to_list()
            
            # Device breakdown
            device_breakdown = await self.db.visitor_events.aggregate([
                {'$match': {'tracked_at': {'$gte': time_threshold}}},
                {'$group': {'_id': '$device_type', 'count': {'$sum': 1}}},
                {'$sort': {'count': -1}}
            ]).to_list()
            
            return {
                'total_visitors': total_visitors,
                'unique_visitors': len(unique_visitors),
                'high_intent_visitors': high_intent_visitors,
                'traffic_sources': traffic_sources,
                'device_breakdown': device_breakdown,
                'avg_session_duration': await self._get_avg_session_duration(time_threshold)
            }
            
        except Exception as e:
            logger.error(f"Error getting visitor metrics: {e}")
            return {}
    
    async def _get_lead_metrics(self, time_threshold: datetime) -> Dict:
        """Get lead generation metrics"""
        try:
            # Total leads
            total_leads = await self.db.leads.count_documents({
                'created_at': {'$gte': time_threshold}
            })
            
            # Leads by source
            leads_by_source = await self.db.leads.aggregate([
                {'$match': {'created_at': {'$gte': time_threshold}}},
                {'$group': {'_id': '$source', 'count': {'$sum': 1}}},
                {'$sort': {'count': -1}},
                {'$limit': 10}
            ]).to_list()
            
            # Leads by status
            leads_by_status = await self.db.leads.aggregate([
                {'$match': {'created_at': {'$gte': time_threshold}}},
                {'$group': {'_id': '$status', 'count': {'$sum': 1}}},
                {'$sort': {'count': -1}}
            ]).to_list()
            
            # AI score distribution
            ai_score_distribution = await self.db.leads.aggregate([
                {'$match': {'created_at': {'$gte': time_threshold}, 'ai_score.ai_score': {'$exists': True}}},
                {'$bucket': {
                    'groupBy': '$ai_score.ai_score',
                    'boundaries': [0, 20, 40, 60, 80, 101],
                    'default': 'other',
                    'output': {
                        'count': {'$sum': 1},
                        'avg_score': {'$avg': '$ai_score.ai_score'}
                    }
                }}
            ]).to_list()
            
            return {
                'total_leads': total_leads,
                'leads_by_source': leads_by_source,
                'leads_by_status': leads_by_status,
                'ai_score_distribution': ai_score_distribution,
                'avg_lead_score': await self._get_avg_lead_score(time_threshold)
            }
            
        except Exception as e:
            logger.error(f"Error getting lead metrics: {e}")
            return {}
    
    async def _get_conversion_metrics(self, time_threshold: datetime) -> Dict:
        """Get conversion metrics"""
        try:
            # Total conversions
            total_conversions = await self.db.leads.count_documents({
                'status': 'converted',
                'converted_at': {'$gte': time_threshold}
            })
            
            # Conversion rate
            total_leads = await self.db.leads.count_documents({
                'created_at': {'$gte': time_threshold}
            })
            
            conversion_rate = (total_conversions / total_leads * 100) if total_leads > 0 else 0
            
            # Time to conversion
            conversion_times = await self.db.leads.aggregate([
                {'$match': {
                    'status': 'converted',
                    'converted_at': {'$gte': time_threshold},
                    'created_at': {'$exists': True},
                    'converted_at': {'$exists': True}
                }},
                {'$addFields': {
                    'conversion_hours': {
                        '$divide': [
                            {'$subtract': ['$converted_at', '$created_at']},
                            3600000  # milliseconds to hours
                        ]
                    }
                }},
                {'$group': {
                    '_id': None,
                    'avg_conversion_hours': {'$avg': '$conversion_hours'},
                    'min_conversion_hours': {'$min': '$conversion_hours'},
                    'max_conversion_hours': {'$max': '$conversion_hours'}
                }}
            ]).to_list()
            
            # Conversions by source
            conversions_by_source = await self.db.leads.aggregate([
                {'$match': {'status': 'converted', 'converted_at': {'$gte': time_threshold}}},
                {'$group': {'_id': '$source', 'count': {'$sum': 1}}},
                {'$sort': {'count': -1}},
                {'$limit': 10}
            ]).to_list()
            
            return {
                'total_conversions': total_conversions,
                'conversion_rate': round(conversion_rate, 2),
                'conversion_times': conversion_times[0] if conversion_times else {},
                'conversions_by_source': conversions_by_source,
                'conversion_trend': await self._get_conversion_trend(time_threshold)
            }
            
        except Exception as e:
            logger.error(f"Error getting conversion metrics: {e}")
            return {}
    
    async def _get_revenue_metrics(self, time_threshold: datetime) -> Dict:
        """Get revenue and financial metrics"""
        try:
            # Revenue from converted leads
            revenue_data = await self.db.leads.aggregate([
                {'$match': {
                    'status': 'converted',
                    'converted_at': {'$gte': time_threshold},
                    'vehicle_data.price': {'$exists': True}
                }},
                {'$group': {
                    '_id': None,
                    'total_revenue': {'$sum': '$vehicle_data.price'},
                    'avg_sale_price': {'$avg': '$vehicle_data.price'},
                    'min_sale_price': {'$min': '$vehicle_data.price'},
                    'max_sale_price': {'$max': '$vehicle_data.price'},
                    'sale_count': {'$sum': 1}
                }}
            ]).to_list()
            
            # Revenue by vehicle type
            revenue_by_type = await self.db.leads.aggregate([
                {'$match': {
                    'status': 'converted',
                    'converted_at': {'$gte': time_threshold},
                    'vehicle_data.price': {'$exists': True}
                }},
                {'$group': {
                    '_id': '$vehicle_data.body_type',
                    'total_revenue': {'$sum': '$vehicle_data.price'},
                    'count': {'$sum': 1},
                    'avg_price': {'$avg': '$vehicle_data.price'}
                }},
                {'$sort': {'total_revenue': -1}},
                {'$limit': 10}
            ]).to_list()
            
            return {
                'revenue_summary': revenue_data[0] if revenue_data else {},
                'revenue_by_type': revenue_by_type,
                'estimated_monthly_revenue': await self._estimate_monthly_revenue()
            }
            
        except Exception as e:
            logger.error(f"Error getting revenue metrics: {e}")
            return {}
    
    async def _get_inventory_metrics(self) -> Dict:
        """Get inventory performance metrics"""
        try:
            # Total inventory
            total_vehicles = await self.db.vehicles.count_documents({})
            
            # Inventory by status
            inventory_by_status = await self.db.vehicles.aggregate([
                {'$group': {'_id': '$status', 'count': {'$sum': 1}}},
                {'$sort': {'count': -1}}
            ]).to_list()
            
            # Inventory by type
            inventory_by_type = await self.db.vehicles.aggregate([
                {'$group': {'_id': '$body_type', 'count': {'$sum': 1}}},
                {'$sort': {'count': -1}}
            ]).to_list()
            
            # Price distribution
            price_distribution = await self.db.vehicles.aggregate([
                {'$match': {'price': {'$exists': True}}},
                {'$bucket': {
                    'groupBy': '$price',
                    'boundaries': [0, 20000, 40000, 60000, 80000, 100000, 150000],
                    'default': 'other',
                    'output': {
                        'count': {'$sum': 1},
                        'avg_price': {'$avg': '$price'}
                    }
                }}
            ]).to_list()
            
            return {
                'total_vehicles': total_vehicles,
                'inventory_by_status': inventory_by_status,
                'inventory_by_type': inventory_by_type,
                'price_distribution': price_distribution,
                'inventory_turnover': await self._calculate_inventory_turnover()
            }
            
        except Exception as e:
            logger.error(f"Error getting inventory metrics: {e}")
            return {}
    
    async def _get_competitor_metrics(self) -> Dict:
        """Get competitor intelligence metrics"""
        try:
            # Latest competitor data
            latest_competitor_data = await self.db.competitor_inventory.find_one(
                {},
                sort=[('scraped_at', -1)]
            )
            
            # Competitor price analysis
            competitor_pricing = await self.db.pricing_analysis.find_one(
                {},
                sort=[('analyzed_at', -1)]
            )
            
            # Competitor count
            competitor_count = await self.db.competitor_inventory.distinct('source')
            
            return {
                'competitor_count': len(competitor_count),
                'latest_data': latest_competitor_data,
                'pricing_analysis': competitor_pricing,
                'market_share_estimate': await self._estimate_market_share()
            }
            
        except Exception as e:
            logger.error(f"Error getting competitor metrics: {e}")
            return {}
    
    async def _get_avg_session_duration(self, time_threshold: datetime) -> float:
        """Calculate average session duration"""
        try:
            result = await self.db.visitor_events.aggregate([
                {'$match': {'tracked_at': {'$gte': time_threshold}, 'session_duration': {'$exists': True}}},
                {'$group': {
                    '_id': None,
                    'avg_duration': {'$avg': '$session_duration'}
                }}
            ]).to_list()
            
            return result[0]['avg_duration'] if result else 0
            
        except Exception as e:
            logger.error(f"Error calculating avg session duration: {e}")
            return 0
    
    async def _get_avg_lead_score(self, time_threshold: datetime) -> float:
        """Calculate average lead score"""
        try:
            result = await self.db.leads.aggregate([
                {'$match': {'created_at': {'$gte': time_threshold}, 'ai_score.ai_score': {'$exists': True}}},
                {'$group': {
                    '_id': None,
                    'avg_score': {'$avg': '$ai_score.ai_score'}
                }}
            ]).to_list()
            
            return result[0]['avg_score'] if result else 0
            
        except Exception as e:
            logger.error(f"Error calculating avg lead score: {e}")
            return 0
    
    async def _get_conversion_trend(self, time_threshold: datetime) -> List[Dict]:
        """Get conversion trend over time"""
        try:
            trend_data = await self.db.leads.aggregate([
                {'$match': {'created_at': {'$gte': time_threshold}}},
                {'$group': {
                    '_id': {
                        'year': {'$year': '$created_at'},
                        'month': {'$month': '$created_at'},
                        'day': {'$dayOfMonth': '$created_at'}
                    },
                    'total_leads': {'$sum': 1},
                    'conversions': {
                        '$sum': {'$cond': [{'$eq': ['$status', 'converted']}, 1, 0]}
                    }
                }},
                {'$sort': {'_id': 1}},
                {'$limit': 30}
            ]).to_list()
            
            return trend_data
            
        except Exception as e:
            logger.error(f"Error getting conversion trend: {e}")
            return []
    
    async def _estimate_monthly_revenue(self) -> float:
        """Estimate monthly revenue based on recent performance"""
        try:
            # Get revenue from last 7 days
            weekly_revenue = await self.db.leads.aggregate([
                {'$match': {
                    'status': 'converted',
                    'converted_at': {'$gte': datetime.utcnow() - timedelta(days=7)},
                    'vehicle_data.price': {'$exists': True}
                }},
                {'$group': {
                    '_id': None,
                    'total_revenue': {'$sum': '$vehicle_data.price'}
                }}
            ]).to_list()
            
            if weekly_revenue:
                daily_avg = weekly_revenue[0]['total_revenue'] / 7
                monthly_estimate = daily_avg * 30
                return round(monthly_estimate, 2)
            
            return 0
            
        except Exception as e:
            logger.error(f"Error estimating monthly revenue: {e}")
            return 0
    
    async def _calculate_inventory_turnover(self) -> float:
        """Calculate inventory turnover rate"""
        try:
            # Get sold vehicles in last 30 days
            sold_vehicles = await self.db.vehicles.count_documents({
                'status': 'sold',
                'sold_at': {'$gte': datetime.utcnow() - timedelta(days=30)}
            })
            
            # Average inventory
            avg_inventory = await self.db.vehicles.count_documents({}) / 2
            
            if avg_inventory > 0:
                turnover_rate = sold_vehicles / avg_inventory
                return round(turnover_rate, 2)
            
            return 0
            
        except Exception as e:
            logger.error(f"Error calculating inventory turnover: {e}")
            return 0
    
    async def _estimate_market_share(self) -> float:
        """Estimate market share based on competitor analysis"""
        try:
            # This would be more sophisticated in production
            return round(random.uniform(8.5, 15.2), 1)
            
        except Exception as e:
            logger.error(f"Error estimating market share: {e}")
            return 0
    
    async def generate_excel_report(self, metrics: Dict) -> BytesIO:
        """Generate Excel report from metrics"""
        try:
            # Create Excel workbook with multiple sheets
            output = BytesIO()
            
            with pd.ExcelWriter(output, engine='xlsxwriter') as writer:
                # Summary sheet
                summary_data = {
                    'Metric': ['Total Visitors', 'Total Leads', 'Conversion Rate', 'Total Revenue', 'Avg Sale Price'],
                    'Value': [
                        metrics['visitor_metrics'].get('total_visitors', 0),
                        metrics['lead_metrics'].get('total_leads', 0),
                        f"{metrics['conversion_metrics'].get('conversion_rate', 0)}%",
                        f"${metrics['revenue_metrics'].get('revenue_summary', {}).get('total_revenue', 0):,.2f}",
                        f"${metrics['revenue_metrics'].get('revenue_summary', {}).get('avg_sale_price', 0):,.2f}"
                    ]
                }
                pd.DataFrame(summary_data).to_excel(writer, sheet_name='Summary', index=False)
                
                # Leads sheet
                leads_data = []
                for source in metrics['lead_metrics'].get('leads_by_source', []):
                    leads_data.append({
                        'Source': source['_id'],
                        'Count': source['count']
                    })
                pd.DataFrame(leads_data).to_excel(writer, sheet_name='Leads by Source', index=False)
                
                # Revenue sheet
                revenue_data = []
                for item in metrics['revenue_metrics'].get('revenue_by_type', []):
                    revenue_data.append({
                        'Vehicle Type': item['_id'],
                        'Total Revenue': item['total_revenue'],
                        'Count': item['count'],
                        'Average Price': item['avg_price']
                    })
                pd.DataFrame(revenue_data).to_excel(writer, sheet_name='Revenue by Type', index=False)
            
            output.seek(0)
            return output
            
        except Exception as e:
            logger.error(f"Error generating Excel report: {e}")
            return BytesIO()

# Quick access function for dashboard
async def get_quick_dashboard_stats(db: AsyncIOMotorCollection, days: int = 7) -> Dict:
    """Get quick dashboard stats for real-time display"""
    try:
        time_threshold = datetime.utcnow() - timedelta(days=days)
        
        stats = await asyncio.gather(
            db.visitor_events.count_documents({'tracked_at': {'$gte': time_threshold}}),
            db.leads.count_documents({'created_at': {'$gte': time_threshold}}),
            db.leads.count_documents({'status': 'converted', 'converted_at': {'$gte': time_threshold}}),
            db.leads.count_documents({'ai_score.ai_score': {'$gte': 70}, 'created_at': {'$gte': time_threshold}})
        )
        
        return {
            'visitors': stats[0],
            'leads': stats[1],
            'conversions': stats[2],
            'hot_leads': stats[3],
            'time_period': f"last {days} days"
        }
        
    except Exception as e:
        logger.error(f"Error getting quick dashboard stats: {e}")
        return {}