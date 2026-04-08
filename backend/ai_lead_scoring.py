"""
AI-Powered Lead Scoring and Prioritization System
Uses machine learning to score and prioritize leads for maximum conversion
"""

import logging
from datetime import datetime, timedelta
from typing import Dict, List, Optional, Any
import numpy as np
from sklearn.ensemble import RandomForestClassifier
from sklearn.preprocessing import LabelEncoder
from sklearn.model_selection import train_test_split
import pandas as pd
from motor.motor_asyncio import AsyncIOMotorCollection
import pickle
import asyncio

logger = logging.getLogger(__name__)

class AILeadScoring:
    """AI-powered lead scoring and prioritization system"""
    
    def __init__(self, db_collection: AsyncIOMotorCollection):
        self.db = db_collection
        self.model = None
        self.label_encoders = {}
        self.feature_columns = [
            'intent_score', 'page_views', 'session_duration', 'returning_visitor',
            'device_type', 'traffic_source', 'time_of_day', 'day_of_week',
            'pages_visited_count', 'vehicle_views', 'financing_interest',
            'trade_in_interest', 'contact_form_views'
        ]
    
    async def train_model(self, training_data: Optional[List[Dict]] = None):
        """Train the AI model on historical lead data"""
        try:
            if training_data is None:
                # Get historical data from database
                training_data = await self._get_training_data()
            
            if not training_data:
                logger.warning("No training data available")
                return False
            
            # Prepare features and labels
            X, y = self._prepare_training_data(training_data)
            
            if len(X) == 0:
                logger.warning("No valid training samples")
                return False
            
            # Split data
            X_train, X_test, y_train, y_test = train_test_split(
                X, y, test_size=0.2, random_state=42
            )
            
            # Train Random Forest classifier
            self.model = RandomForestClassifier(
                n_estimators=100,
                max_depth=10,
                random_state=42,
                class_weight='balanced'
            )
            
            self.model.fit(X_train, y_train)
            
            # Evaluate model
            train_score = self.model.score(X_train, y_train)
            test_score = self.model.score(X_test, y_test)
            
            logger.info(f"AI model trained - Train score: {train_score:.3f}, Test score: {test_score:.3f}")
            
            # Save model
            await self._save_model()
            
            return True
            
        except Exception as e:
            logger.error(f"Error training AI model: {e}")
            return False
    
    async def _get_training_data(self) -> List[Dict]:
        """Get historical lead data for training"""
        try:
            # Get leads from the last 90 days with known outcomes
            training_data = await self.db.leads.find({
                'created_at': {'$gte': datetime.utcnow() - timedelta(days=90)},
                'conversion_status': {'$in': ['converted', 'not_converted']}
            }).to_list(length=1000)
            
            return training_data
            
        except Exception as e:
            logger.error(f"Error getting training data: {e}")
            return []
    
    def _prepare_training_data(self, leads: List[Dict]) -> tuple:
        """Prepare features and labels for training"""
        try:
            features = []
            labels = []
            
            for lead in leads:
                # Extract features
                feature_vector = self._extract_features(lead)
                if feature_vector is not None:
                    features.append(feature_vector)
                    
                    # Convert label (1 for converted, 0 for not converted)
                    label = 1 if lead.get('conversion_status') == 'converted' else 0
                    labels.append(label)
            
            return np.array(features), np.array(labels)
            
        except Exception as e:
            logger.error(f"Error preparing training data: {e}")
            return np.array([]), np.array([])
    
    def _extract_features(self, lead: Dict) -> Optional[List[float]]:
        """Extract features from lead data"""
        try:
            features = []
            
            # Numeric features
            features.append(lead.get('intent_score', 0))
            features.append(lead.get('page_views', 0))
            features.append(lead.get('session_duration', 0))
            features.append(1 if lead.get('returning_visitor') else 0)
            
            # Categorical features (encoded)
            device_type = lead.get('device_type', 'unknown')
            features.append(self._encode_category('device_type', device_type))
            
            traffic_source = lead.get('traffic_source', 'direct')
            features.append(self._encode_category('traffic_source', traffic_source))
            
            # Time-based features
            created_at = lead.get('created_at', datetime.utcnow())
            if isinstance(created_at, str):
                created_at = datetime.fromisoformat(created_at)
            
            features.append(created_at.hour / 24.0)  # Time of day
            features.append(created_at.weekday() / 7.0)  # Day of week
            
            # Behavioral features
            pages_visited = lead.get('pages_visited', [])
            features.append(len(pages_visited))
            
            features.append(sum(1 for page in pages_visited if 'vehicle' in page))
            features.append(1 if any('financing' in page for page in pages_visited) else 0)
            features.append(1 if any('trade-in' in page for page in pages_visited) else 0)
            features.append(1 if any('contact' in page for page in pages_visited) else 0)
            
            return features
            
        except Exception as e:
            logger.error(f"Error extracting features: {e}")
            return None
    
    def _encode_category(self, category: str, value: str) -> float:
        """Encode categorical values"""
        if category not in self.label_encoders:
            self.label_encoders[category] = LabelEncoder()
        
        # Fit encoder if needed
        if not hasattr(self.label_encoders[category], 'classes_'):
            # Get all possible values for this category
            all_values = ['unknown', 'direct', 'organic_search', 'social_facebook', 
                         'social_instagram', 'referral', 'desktop', 'mobile', 'tablet']
            self.label_encoders[category].fit(all_values)
        
        try:
            encoded = self.label_encoders[category].transform([value])[0]
            return float(encoded) / len(self.label_encoders[category].classes_)
        except:
            return 0.0
    
    async def score_lead(self, lead_data: Dict) -> Dict:
        """Score a new lead using AI model"""
        try:
            if self.model is None:
                # Try to load saved model
                if not await self._load_model():
                    # Train new model if no saved model exists
                    await self.train_model()
            
            if self.model is None:
                # Fallback to basic scoring
                return await self._fallback_scoring(lead_data)
            
            # Extract features
            features = self._extract_features(lead_data)
            if features is None:
                return await self._fallback_scoring(lead_data)
            
            # Predict conversion probability
            probability = self.model.predict_proba([features])[0][1]  # Probability of class 1 (conversion)
            
            # Convert to score 0-100
            ai_score = round(probability * 100, 1)
            
            # Determine priority
            priority = self._determine_priority(ai_score)
            
            # Get AI insights
            insights = await self._generate_insights(lead_data, ai_score)
            
            return {
                'ai_score': ai_score,
                'priority': priority,
                'conversion_probability': probability,
                'insights': insights,
                'scored_at': datetime.utcnow(),
                'model_version': 'ai_v1'
            }
            
        except Exception as e:
            logger.error(f"Error scoring lead with AI: {e}")
            return await self._fallback_scoring(lead_data)
    
    async def _fallback_scoring(self, lead_data: Dict) -> Dict:
        """Fallback scoring when AI model is unavailable"""
        try:
            # Basic scoring based on intent and engagement
            intent_score = lead_data.get('intent_score', 0)
            page_views = lead_data.get('page_views', 0)
            session_duration = lead_data.get('session_duration', 0)
            
            # Calculate basic score
            basic_score = min(100, intent_score + (page_views * 5) + (session_duration / 60))
            
            priority = self._determine_priority(basic_score)
            
            return {
                'ai_score': round(basic_score, 1),
                'priority': priority,
                'conversion_probability': basic_score / 100,
                'insights': ['Using fallback scoring model'],
                'scored_at': datetime.utcnow(),
                'model_version': 'fallback_v1'
            }
            
        except Exception as e:
            logger.error(f"Error in fallback scoring: {e}")
            return {
                'ai_score': 0,
                'priority': 'cold',
                'conversion_probability': 0.0,
                'insights': ['Scoring system error'],
                'scored_at': datetime.utcnow(),
                'model_version': 'error'
            }
    
    def _determine_priority(self, score: float) -> str:
        """Determine lead priority based on score"""
        if score >= 85:
            return 'hot'
        elif score >= 65:
            return 'warm_high'
        elif score >= 45:
            return 'warm_low'
        elif score >= 25:
            return 'cool'
        else:
            return 'cold'
    
    async def _generate_insights(self, lead_data: Dict, score: float) -> List[str]:
        """Generate AI insights for the lead"""
        insights = []
        
        try:
            # Behavioral insights
            if lead_data.get('returning_visitor'):
                insights.append("Returning visitor - higher conversion likelihood")
            
            if lead_data.get('session_duration', 0) > 300:  # 5 minutes
                insights.append("Extended session duration indicates strong interest")
            
            # Page-specific insights
            pages_visited = lead_data.get('pages_visited', [])
            if any('vehicle' in page for page in pages_visited):
                insights.append("Viewed vehicle details - specific interest detected")
            
            if any('financing' in page for page in pages_visited):
                insights.append("Financing page visit - purchase readiness indicated")
            
            # Score-based insights
            if score >= 80:
                insights.append("High conversion probability - immediate follow-up recommended")
            elif score >= 60:
                insights.append("Good conversion potential - follow up within 24 hours")
            
            # Time-based insights
            created_hour = lead_data.get('created_at', datetime.utcnow()).hour
            if 9 <= created_hour <= 17:
                insights.append("Business hours activity - likely serious inquiry")
            
        except Exception as e:
            logger.error(f"Error generating insights: {e}")
            insights.append("Insights generation error")
        
        return insights
    
    async def _save_model(self):
        """Save trained model to database"""
        try:
            if self.model is None:
                return
            
            # Serialize model
            model_bytes = pickle.dumps({
                'model': self.model,
                'label_encoders': self.label_encoders,
                'feature_columns': self.feature_columns,
                'trained_at': datetime.utcnow()
            })
            
            # Save to database
            await self.db.ai_models.update_one(
                {'model_type': 'lead_scoring'},
                {
                    '$set': {
                        'model_data': model_bytes,
                        'version': 'v1',
                        'last_updated': datetime.utcnow()
                    }
                },
                upsert=True
            )
            
            logger.info("AI model saved to database")
            
        except Exception as e:
            logger.error(f"Error saving AI model: {e}")
    
    async def _load_model(self) -> bool:
        """Load trained model from database"""
        try:
            saved_model = await self.db.ai_models.find_one(
                {'model_type': 'lead_scoring'},
                sort=[('last_updated', -1)]
            )
            
            if not saved_model or 'model_data' not in saved_model:
                return False
            
            # Deserialize model
            model_data = pickle.loads(saved_model['model_data'])
            
            self.model = model_data['model']
            self.label_encoders = model_data['label_encoders']
            self.feature_columns = model_data['feature_columns']
            
            logger.info("AI model loaded from database")
            return True
            
        except Exception as e:
            logger.error(f"Error loading AI model: {e}")
            return False
    
    async def batch_score_leads(self, lead_ids: List[str]) -> Dict[str, Dict]:
        """Score multiple leads in batch"""
        results = {}
        
        try:
            # Get lead data
            leads = await self.db.leads.find({
                '_id': {'$in': lead_ids}
            }).to_list(length=len(lead_ids))
            
            for lead in leads:
                lead_id = str(lead['_id'])
                score_result = await self.score_lead(lead)
                results[lead_id] = score_result
                
                # Update lead with AI score
                await self.db.leads.update_one(
                    {'_id': lead['_id']},
                    {'$set': {'ai_score': score_result}}
                )
            
        except Exception as e:
            logger.error(f"Error in batch scoring: {e}")
        
        return results
    
    async def get_lead_recommendations(self, min_score: float = 70.0) -> List[Dict]:
        """Get recommended leads for follow-up"""
        try:
            # Get leads with high AI scores
            recommended_leads = await self.db.leads.find({
                'ai_score.ai_score': {'$gte': min_score},
                'contact_status': {'$ne': 'contacted'},
                'created_at': {'$gte': datetime.utcnow() - timedelta(days=7)}
            }).sort([('ai_score.ai_score', -1)]).to_list(length=50)
            
            return recommended_leads
            
        except Exception as e:
            logger.error(f"Error getting lead recommendations: {e}")
            return []

# Automated lead routing based on AI scores
async def route_lead_to_sales(lead_data: Dict, ai_scorer: AILeadScoring) -> Dict:
    """Automatically route lead to appropriate sales agent"""
    try:
        # Score lead
        score_result = await ai_scorer.score_lead(lead_data)
        
        # Determine routing based on score and lead characteristics
        priority = score_result['priority']
        
        routing_rules = {
            'hot': {
                'assigned_to': 'senior_sales',
                'follow_up_time': 'immediate',
                'priority_level': 'high'
            },
            'warm_high': {
                'assigned_to': 'sales_team',
                'follow_up_time': '2_hours',
                'priority_level': 'medium'
            },
            'warm_low': {
                'assigned_to': 'junior_sales',
                'follow_up_time': '24_hours',
                'priority_level': 'medium'
            },
            'cool': {
                'assigned_to': 'lead_nurturing',
                'follow_up_time': '48_hours',
                'priority_level': 'low'
            },
            'cold': {
                'assigned_to': 'marketing_automation',
                'follow_up_time': '7_days',
                'priority_level': 'very_low'
            }
        }
        
        routing = routing_rules.get(priority, routing_rules['cold'])
        
        return {
            **routing,
            'ai_score': score_result['ai_score'],
            'routed_at': datetime.utcnow(),
            'lead_id': lead_data.get('_id')
        }
        
    except Exception as e:
        logger.error(f"Error routing lead: {e}")
        return {
            'assigned_to': 'general_queue',
            'follow_up_time': '24_hours',
            'priority_level': 'medium',
            'error': str(e)
        }