from dotenv import load_dotenv
load_dotenv()

from fastapi import FastAPI, APIRouter, HTTPException, Depends, Request, Response, File, UploadFile, BackgroundTasks
from fastapi.staticfiles import StaticFiles
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field
from bson import ObjectId
from typing import List, Optional, Dict, Any
import os, jwt, bcrypt, logging, shutil, uuid, asyncio
from datetime import datetime, timezone, timedelta
from pathlib import Path

# Import advanced systems
from advanced_leads import AdvancedLeadGenerator
from advanced_analytics import AdvancedVisitorAnalytics, get_analytics_dashboard_data
from ai_lead_scoring import AILeadScoring, route_lead_to_sales
from automated_messaging import AutomatedMessagingSystem, run_automated_messaging

UPLOADS_DIR = Path("/app/frontend/public/uploads")
UPLOADS_DIR.mkdir(parents=True, exist_ok=True)

ROOT_DIR = Path(__file__).parent

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI(title="BuyCar Edmonton API")
api_router = APIRouter(prefix="/api")

JWT_SECRET = os.environ.get("JWT_SECRET", "fallback_secret_change_me")
JWT_ALGORITHM = "HS256"

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# Initialize advanced systems
lead_generator = AdvancedLeadGenerator(db.competitor_inventory)
analytics_system = AdvancedVisitorAnalytics(db.visitor_events)
ai_scorer = AILeadScoring(db.leads)
messaging_system = AutomatedMessagingSystem(db.messages)

# Background tasks
@app.on_event("startup")
async def startup_event():
    # Start automated messaging in background
    asyncio.create_task(run_automated_messaging(db))
    
    # Start competitor monitoring
    competitor_urls = [
        "https://teamford.ca",
        "https://edmontonforddealers.ca",
        "https://albertaforddealers.com"
    ]
    asyncio.create_task(lead_generator.monitor_competitor_pricing(competitor_urls))
    
    # Train AI model on startup
    asyncio.create_task(ai_scorer.train_model())
    
    logger.info("Advanced lead generation systems initialized")

# ─── Helpers ─────────────────────────────────────────────────────────────────

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()

def verify_password(plain: str, hashed: str) -> bool:
    return bcrypt.checkpw(plain.encode(), hashed.encode())

def create_access_token(user_id: str, email: str) -> str:
    payload = {
        "sub": user_id,
        "email": email,
        "exp": datetime.now(timezone.utc) + timedelta(hours=24),
        "type": "access"
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(request: Request):
    token = request.cookies.get("access_token")
    if not token:
        auth_header = request.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            token = auth_header[7:]
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user = await db.users.find_one({"_id": ObjectId(payload["sub"])})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        user["_id"] = str(user["_id"])
        user.pop("password_hash", None)
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except (jwt.InvalidTokenError, Exception):
        raise HTTPException(status_code=401, detail="Invalid token")

def serialize_doc(doc):
    if doc is None:
        return None
    doc["id"] = str(doc.pop("_id"))
    return doc

def calculate_lead_score(lead: dict):
    inquiry_weights = {
        "test_drive": 30,
        "financing": 28,
        "trade_in": 24,
        "quote": 22,
        "general": 10,
    }
    source_bonus = {
        "vehicle_detail": 14,
        "financing_page": 12,
        "trade_in_page": 10,
        "chatbot": 8,
        "exit_intent_popup": 6,
    }
    score = inquiry_weights.get((lead.get("inquiry_type") or "general").lower(), 8)
    if lead.get("vehicle_id") or lead.get("vehicle_title"):
        score += 15
    if lead.get("phone") and lead.get("phone") != "N/A":
        score += 12
    if lead.get("email") and lead.get("email") != "chat@noemail.com":
        score += 10
    if len((lead.get("message") or "").strip()) >= 30:
        score += 8
    if lead.get("utm_source"):
        score += 8
    score += source_bonus.get((lead.get("source") or "").lower(), 0)
    score = max(5, min(score, 100))
    if score >= 70:
        tier = "hot"
    elif score >= 40:
        tier = "warm"
    else:
        tier = "cold"
    return score, tier

# ─── Models ──────────────────────────────────────────────────────────────────

class LoginRequest(BaseModel):
    email: str
    password: str

class VehicleCreate(BaseModel):
    title: str
    make: str
    model: str
    year: int
    price: float
    original_price: Optional[float] = None
    mileage: Optional[int] = None
    condition: str = "used"
    body_type: str = "SUV"
    color: str = ""
    transmission: str = "Automatic"
    fuel_type: str = "Gasoline"
    engine: str = ""
    description: str = ""
    features: List[str] = []
    images: List[str] = []
    status: str = "available"
    is_featured: bool = False
    vin: str = ""
    stock_number: str = ""

class LeadCreate(BaseModel):
    name: str
    email: str
    phone: str
    vehicle_id: Optional[str] = None
    vehicle_title: Optional[str] = None
    inquiry_type: str = "general"
    message: str = ""
    budget: Optional[str] = None
    source: str = "website"
    session_id: str = ""
    landing_page: str = ""
    referrer: str = ""
    utm_source: str = ""
    utm_medium: str = ""
    utm_campaign: str = ""
    utm_content: str = ""
    utm_term: str = ""

class LeadUpdate(BaseModel):
    status: str

class ContactCreate(BaseModel):
    name: str
    email: str
    phone: str = ""
    subject: str = ""
    message: str
    session_id: str = ""
    landing_page: str = ""
    referrer: str = ""
    utm_source: str = ""
    utm_medium: str = ""
    utm_campaign: str = ""
    utm_content: str = ""
    utm_term: str = ""

class VisitorEventCreate(BaseModel):
    session_id: str
    event_type: str
    vehicle_id: str = ""
    vehicle_title: str = ""
    page: str = ""
    referrer: str = ""
    source: str = "website"
    utm_source: str = ""
    utm_medium: str = ""
    utm_campaign: str = ""
    utm_content: str = ""
    utm_term: str = ""

# ─── Sample Data ─────────────────────────────────────────────────────────────

SAMPLE_VEHICLES = [
    {
        "title": "2024 Ford F-150 XLT SuperCrew",
        "make": "Ford", "model": "F-150", "year": 2024, "price": 58900, "original_price": 62000,
        "mileage": None, "condition": "new", "body_type": "Truck", "color": "Magnetic Gray",
        "transmission": "Automatic", "fuel_type": "Gasoline", "engine": "3.5L EcoBoost V6",
        "description": "The 2024 Ford F-150 XLT SuperCrew is built for those who demand more from their truck. Featuring Ford's legendary EcoBoost engine, this F-150 combines raw power with impressive fuel efficiency. Perfect for Edmonton winters with available 4x4 capability.",
        "features": ["4WD", "Backup Camera", "Apple CarPlay", "Android Auto", "Heated Seats", "Remote Start", "Tow Package", "LED Headlights", "Sync 4 Infotainment"],
        "images": ["https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800&q=80", "https://images.unsplash.com/photo-1647686375417-dcef5c49aa15?w=800&q=80"],
        "status": "available", "is_featured": True, "vin": "", "stock_number": "F24-001"
    },
    {
        "title": "2023 Toyota RAV4 XLE Premium",
        "make": "Toyota", "model": "RAV4", "year": 2023, "price": 42500, "original_price": 45000,
        "mileage": 18500, "condition": "used", "body_type": "SUV", "color": "Midnight Black",
        "transmission": "Automatic", "fuel_type": "Hybrid", "engine": "2.5L Hybrid",
        "description": "Exceptional 2023 Toyota RAV4 XLE Premium Hybrid with only 18,500 km. This Edmonton favourite offers Toyota's proven hybrid system with outstanding fuel economy, perfect for city commuting and highway drives across Alberta.",
        "features": ["AWD", "Hybrid System", "Sunroof", "Heated Seats", "Safety Sense 2.0", "Wireless Charging", "Apple CarPlay", "JBL Audio", "Backup Camera"],
        "images": ["https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?w=800&q=80", "https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?w=800&q=80"],
        "status": "available", "is_featured": True, "vin": "", "stock_number": "T23-002"
    },
    {
        "title": "2024 Chevrolet Silverado 1500 LTZ",
        "make": "Chevrolet", "model": "Silverado 1500", "year": 2024, "price": 67500, "original_price": None,
        "mileage": None, "condition": "new", "body_type": "Truck", "color": "Summit White",
        "transmission": "Automatic", "fuel_type": "Gasoline", "engine": "6.2L V8",
        "description": "The 2024 Silverado 1500 LTZ redefines what a full-size truck can be. With its powerful 6.2L V8 engine and luxurious interior, this truck handles Edmonton's toughest conditions with ease while keeping you comfortable.",
        "features": ["4WD", "6.2L V8", "Leather Interior", "Bose Audio", "360 Camera", "Remote Start", "Power Running Boards", "Trailer Brake Controller", "Wireless CarPlay"],
        "images": ["https://images.unsplash.com/photo-1612825173281-9a193378527e?w=800&q=80", "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800&q=80"],
        "status": "available", "is_featured": True, "vin": "", "stock_number": "C24-003"
    },
    {
        "title": "2023 Jeep Grand Cherokee Overland",
        "make": "Jeep", "model": "Grand Cherokee", "year": 2023, "price": 54900, "original_price": 58000,
        "mileage": 22000, "condition": "used", "body_type": "SUV", "color": "Velvet Red",
        "transmission": "Automatic", "fuel_type": "Gasoline", "engine": "5.7L HEMI V8",
        "description": "2023 Jeep Grand Cherokee Overland with 22,000 km. Experience luxury meets capability. The HEMI V8 provides incredible power while the Quadra-Drive II system conquers any terrain Alberta throws at you.",
        "features": ["Quadra-Drive II", "HEMI V8", "Panoramic Sunroof", "McIntosh Audio", "Nappa Leather", "Night Vision", "Air Suspension", "Trailer Tow Group"],
        "images": ["https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?w=800&q=80", "https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?w=800&q=80"],
        "status": "available", "is_featured": False, "vin": "", "stock_number": "J23-004"
    },
    {
        "title": "2024 Tesla Model Y Long Range AWD",
        "make": "Tesla", "model": "Model Y", "year": 2024, "price": 62900, "original_price": 65000,
        "mileage": None, "condition": "new", "body_type": "SUV", "color": "Pearl White",
        "transmission": "Automatic", "fuel_type": "Electric", "engine": "Dual Motor Electric",
        "description": "The 2024 Tesla Model Y Long Range AWD offers an exceptional 533 km range — perfect for Edmonton to Calgary and back. With over-the-air updates and Tesla's Autopilot, this is the future of driving, available today.",
        "features": ["Autopilot", "533 km Range", "AWD", "15\" Touchscreen", "Premium Audio", "Full Self-Driving Ready", "Supercharger Access", "Over-the-Air Updates"],
        "images": ["https://images.unsplash.com/photo-1677759337580-8f1ed41e8c9b?w=800&q=80", "https://images.unsplash.com/photo-1773213893330-f56d5be47f3d?w=800&q=80"],
        "status": "available", "is_featured": True, "vin": "", "stock_number": "T24-005"
    },
    {
        "title": "2022 Honda Civic Sport Touring",
        "make": "Honda", "model": "Civic", "year": 2022, "price": 27900, "original_price": 30500,
        "mileage": 35000, "condition": "used", "body_type": "Sedan", "color": "Sonic Gray Pearl",
        "transmission": "CVT Automatic", "fuel_type": "Gasoline", "engine": "1.5L Turbo",
        "description": "2022 Honda Civic Sport Touring with 35,000 km. Known for reliability and fuel efficiency, this Civic is perfect for Edmonton commuters. One owner, full service history, no accidents.",
        "features": ["Honda Sensing", "Sunroof", "Heated Seats", "Apple CarPlay", "Android Auto", "Bose Audio", "Remote Start", "Lane Keep Assist"],
        "images": ["https://images.unsplash.com/photo-1606152421802-db97b9c7a11b?w=800&q=80", "https://images.unsplash.com/photo-1592049670476-a2cfd1a8f2ae?w=800&q=80"],
        "status": "available", "is_featured": False, "vin": "", "stock_number": "H22-006"
    },
    {
        "title": "2024 Ford Mustang GT Premium",
        "make": "Ford", "model": "Mustang", "year": 2024, "price": 51900, "original_price": None,
        "mileage": None, "condition": "new", "body_type": "Coupe", "color": "Race Red",
        "transmission": "6-Speed Manual", "fuel_type": "Gasoline", "engine": "5.0L Coyote V8",
        "description": "Feel the heartbeat of American muscle. The 2024 Ford Mustang GT Premium with the iconic 5.0L Coyote V8 produces 480 horsepower and a sound that turns heads on every Edmonton street.",
        "features": ["5.0L V8 480HP", "6-Speed Manual", "Brembo Brakes", "MagneRide Suspension", "B&O Sound", "SYNC 4", "12\" Digital Cluster", "Launch Control"],
        "images": ["https://images.unsplash.com/photo-1544636331-e26879cd4d9b?w=800&q=80", "https://images.unsplash.com/photo-1592032857148-5658283bb67b?w=800&q=80"],
        "status": "available", "is_featured": True, "vin": "", "stock_number": "F24-007"
    },
    {
        "title": "2022 Toyota Highlander XLE AWD",
        "make": "Toyota", "model": "Highlander", "year": 2022, "price": 48500, "original_price": 52000,
        "mileage": 28000, "condition": "used", "body_type": "SUV", "color": "Blueprint Blue",
        "transmission": "Automatic", "fuel_type": "Gasoline", "engine": "3.5L V6",
        "description": "2022 Toyota Highlander XLE AWD, 7-passenger family SUV with 28,000 km. Perfect for large Alberta families, featuring Toyota's legendary reliability, spacious 3-row seating, and capable AWD.",
        "features": ["AWD", "7-Passenger", "Sunroof", "Heated Leather Seats", "Toyota Safety Sense", "Apple CarPlay", "Wireless Charging", "Power Liftgate", "360 Camera"],
        "images": ["https://images.unsplash.com/photo-1760978632114-0939f0d60045?w=800&q=80", "https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?w=800&q=80"],
        "status": "available", "is_featured": False, "vin": "", "stock_number": "T22-008"
    }
]

async def seed_sample_vehicles():
    now = datetime.now(timezone.utc).isoformat()
    for v in SAMPLE_VEHICLES:
        v["created_at"] = now
        v["updated_at"] = now
    await db.vehicles.insert_many(SAMPLE_VEHICLES)
    logger.info(f"Seeded {len(SAMPLE_VEHICLES)} sample vehicles")

# ─── Startup ─────────────────────────────────────────────────────────────────

@app.on_event("startup")
async def startup():
    await db.users.create_index("email", unique=True)
    await db.vehicles.create_index([("make", 1), ("model", 1)])
    await db.leads.create_index("created_at")
    await db.visitor_events.create_index("created_at")
    await db.visitor_events.create_index("session_id")

    admin_email = os.environ.get("ADMIN_EMAIL", "admin@buycar.ca")
    admin_password = os.environ.get("ADMIN_PASSWORD", "BuyCar2024!")
    existing = await db.users.find_one({"email": admin_email})
    if existing is None:
        await db.users.insert_one({
            "email": admin_email,
            "password_hash": hash_password(admin_password),
            "name": "BuyCar Admin",
            "role": "admin",
            "created_at": datetime.now(timezone.utc).isoformat()
        })
        logger.info(f"Admin user seeded: {admin_email}")
    elif not verify_password(admin_password, existing.get("password_hash", "")):
        await db.users.update_one(
            {"email": admin_email},
            {"$set": {"password_hash": hash_password(admin_password)}}
        )

    count = await db.vehicles.count_documents({})
    if count == 0:
        await seed_sample_vehicles()

    logger.info("BuyCar Edmonton API started successfully")

# ─── Auth Routes ─────────────────────────────────────────────────────────────

@api_router.get("/")
async def root():
    return {"message": "BuyCar Edmonton API v1.0"}

@api_router.post("/auth/login")
async def login(data: LoginRequest, response: Response):
    email = data.email.lower().strip()
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(data.password, user.get("password_hash", "")):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    token = create_access_token(str(user["_id"]), email)
    response.set_cookie(
        key="access_token", value=token, httponly=True,
        samesite="lax", max_age=86400, path="/"
    )
    return {"email": user["email"], "name": user["name"], "role": user["role"]}

@api_router.post("/auth/logout")
async def logout(response: Response):
    response.delete_cookie("access_token", path="/")
    return {"message": "Logged out"}

@api_router.get("/auth/me")
async def me(current_user=Depends(get_current_user)):
    return current_user

# ─── Vehicle Routes ───────────────────────────────────────────────────────────

@api_router.get("/vehicles")
async def get_vehicles(
    search: str = "",
    make: str = "",
    body_type: str = "",
    condition: str = "",
    fuel_type: str = "",
    min_price: Optional[float] = None,
    max_price: Optional[float] = None,
    min_year: Optional[int] = None,
    max_year: Optional[int] = None,
    status: str = "available",
    featured: bool = False,
    limit: int = 24,
    skip: int = 0
):
    query = {}
    if status:
        query["status"] = status
    if featured:
        query["is_featured"] = True
    if make:
        query["make"] = {"$regex": make, "$options": "i"}
    if body_type:
        query["body_type"] = {"$regex": body_type, "$options": "i"}
    if condition:
        query["condition"] = condition
    if fuel_type:
        query["fuel_type"] = {"$regex": fuel_type, "$options": "i"}
    if search:
        query["$or"] = [
            {"title": {"$regex": search, "$options": "i"}},
            {"make": {"$regex": search, "$options": "i"}},
            {"model": {"$regex": search, "$options": "i"}},
            {"description": {"$regex": search, "$options": "i"}},
        ]
    if min_price is not None or max_price is not None:
        price_q = {}
        if min_price is not None:
            price_q["$gte"] = min_price
        if max_price is not None:
            price_q["$lte"] = max_price
        query["price"] = price_q
    if min_year is not None or max_year is not None:
        year_q = {}
        if min_year is not None:
            year_q["$gte"] = min_year
        if max_year is not None:
            year_q["$lte"] = max_year
        query["year"] = year_q

    total = await db.vehicles.count_documents(query)
    cursor = db.vehicles.find(query).sort("created_at", -1).skip(skip).limit(limit)
    vehicles = await cursor.to_list(limit)
    return {
        "vehicles": [serialize_doc(v) for v in vehicles],
        "total": total,
        "skip": skip,
        "limit": limit
    }

@api_router.get("/vehicles/{vehicle_id}")
async def get_vehicle(vehicle_id: str):
    try:
        v = await db.vehicles.find_one({"_id": ObjectId(vehicle_id)})
    except Exception:
        raise HTTPException(400, "Invalid vehicle ID")
    if not v:
        raise HTTPException(404, "Vehicle not found")
    return serialize_doc(v)

@api_router.post("/vehicles")
async def create_vehicle(vehicle: VehicleCreate, current_user=Depends(get_current_user)):
    doc = vehicle.model_dump()
    doc["created_at"] = datetime.now(timezone.utc).isoformat()
    doc["updated_at"] = datetime.now(timezone.utc).isoformat()
    result = await db.vehicles.insert_one(doc)
    doc["id"] = str(result.inserted_id)
    doc.pop("_id", None)
    return doc

@api_router.put("/vehicles/{vehicle_id}")
async def update_vehicle(vehicle_id: str, vehicle: VehicleCreate, current_user=Depends(get_current_user)):
    doc = vehicle.model_dump()
    doc["updated_at"] = datetime.now(timezone.utc).isoformat()
    try:
        result = await db.vehicles.update_one({"_id": ObjectId(vehicle_id)}, {"$set": doc})
    except Exception:
        raise HTTPException(400, "Invalid vehicle ID")
    if result.matched_count == 0:
        raise HTTPException(404, "Vehicle not found")
    updated = await db.vehicles.find_one({"_id": ObjectId(vehicle_id)})
    return serialize_doc(updated)

@api_router.patch("/vehicles/{vehicle_id}/status")
async def update_vehicle_status(vehicle_id: str, data: dict, current_user=Depends(get_current_user)):
    try:
        await db.vehicles.update_one(
            {"_id": ObjectId(vehicle_id)},
            {"$set": {"status": data.get("status"), "updated_at": datetime.now(timezone.utc).isoformat()}}
        )
    except Exception:
        raise HTTPException(400, "Invalid vehicle ID")
    return {"message": "Status updated"}

@api_router.delete("/vehicles/{vehicle_id}")
async def delete_vehicle(vehicle_id: str, current_user=Depends(get_current_user)):
    try:
        result = await db.vehicles.delete_one({"_id": ObjectId(vehicle_id)})
    except Exception:
        raise HTTPException(400, "Invalid vehicle ID")
    if result.deleted_count == 0:
        raise HTTPException(404, "Vehicle not found")
    return {"message": "Vehicle deleted"}

# ─── Lead Routes ─────────────────────────────────────────────────────────────

@api_router.post("/leads")
async def create_lead(lead: LeadCreate):
    doc = lead.model_dump()
    now = datetime.now(timezone.utc).isoformat()
    doc["created_at"] = now
    doc["status"] = "new"
    doc["intent_score"], doc["intent_tier"] = calculate_lead_score(doc)
    result = await db.leads.insert_one(doc)
    if doc.get("session_id"):
        await db.visitor_events.insert_one({
            "session_id": doc["session_id"],
            "event_type": "lead_submitted",
            "vehicle_id": doc.get("vehicle_id", ""),
            "vehicle_title": doc.get("vehicle_title", ""),
            "source": doc.get("source", "website"),
            "created_at": now,
        })
    doc["id"] = str(result.inserted_id)
    doc.pop("_id", None)
    logger.info(f"New lead captured: {lead.name} ({lead.email}) - {lead.inquiry_type}")
    return doc

@api_router.get("/leads")
async def get_leads(current_user=Depends(get_current_user)):
    leads = await db.leads.find({}).sort("created_at", -1).to_list(500)
    return [serialize_doc(l) for l in leads]

@api_router.patch("/leads/{lead_id}")
async def update_lead_status(lead_id: str, data: LeadUpdate, current_user=Depends(get_current_user)):
    try:
        await db.leads.update_one({"_id": ObjectId(lead_id)}, {"$set": {"status": data.status}})
    except Exception:
        raise HTTPException(400, "Invalid lead ID")
    return {"message": "Lead updated"}

@api_router.post("/visitor-events")
async def create_visitor_event(event: VisitorEventCreate):
    doc = event.model_dump()
    doc["created_at"] = datetime.now(timezone.utc).isoformat()
    await db.visitor_events.insert_one(doc)
    return {"ok": True}

@api_router.post("/upload/image")
async def upload_image(file: UploadFile = File(...), current_user=Depends(get_current_user)):
    ext = (file.filename or "img.jpg").rsplit(".", 1)[-1].lower()
    if ext not in ["jpg", "jpeg", "png", "webp", "gif"]:
        raise HTTPException(400, "Invalid file type. Use JPG, PNG, or WebP.")
    filename = f"{uuid.uuid4()}.{ext}"
    filepath = UPLOADS_DIR / filename
    with filepath.open("wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    return {"url": f"/uploads/{filename}", "filename": filename}

@api_router.delete("/leads/{lead_id}")
async def delete_lead(lead_id: str, current_user=Depends(get_current_user)):
    try:
        await db.leads.delete_one({"_id": ObjectId(lead_id)})
    except Exception:
        raise HTTPException(400, "Invalid lead ID")
    return {"message": "Lead deleted"}

# ─── Contact Routes ───────────────────────────────────────────────────────────

@api_router.post("/contact")
async def create_contact(contact: ContactCreate):
    doc = contact.model_dump()
    doc["created_at"] = datetime.now(timezone.utc).isoformat()
    doc["status"] = "new"
    result = await db.contact_messages.insert_one(doc)
    doc["id"] = str(result.inserted_id)
    doc.pop("_id", None)
    return doc

@api_router.get("/contact")
async def get_contacts(current_user=Depends(get_current_user)):
    messages = await db.contact_messages.find({}).sort("created_at", -1).to_list(500)
    return [serialize_doc(m) for m in messages]

@api_router.patch("/contact/{msg_id}")
async def update_contact_status(msg_id: str, data: dict, current_user=Depends(get_current_user)):
    try:
        await db.contact_messages.update_one({"_id": ObjectId(msg_id)}, {"$set": {"status": data.get("status", "read")}})
    except Exception:
        raise HTTPException(400, "Invalid ID")
    return {"message": "Updated"}

# ─── Admin Stats ─────────────────────────────────────────────────────────────

@api_router.get("/admin/stats")
async def get_stats(current_user=Depends(get_current_user)):
    total_vehicles = await db.vehicles.count_documents({})
    available = await db.vehicles.count_documents({"status": "available"})
    sold = await db.vehicles.count_documents({"status": "sold"})
    pending = await db.vehicles.count_documents({"status": "pending"})
    total_leads = await db.leads.count_documents({})
    new_leads = await db.leads.count_documents({"status": "new"})
    contacted = await db.leads.count_documents({"status": "contacted"})
    converted = await db.leads.count_documents({"status": "converted"})
    messages = await db.contact_messages.count_documents({})
    new_messages = await db.contact_messages.count_documents({"status": "new"})
    last_24h = (datetime.now(timezone.utc) - timedelta(hours=24)).isoformat()
    leads_last_24h = await db.leads.count_documents({"created_at": {"$gte": last_24h}})
    return {
        "total_vehicles": total_vehicles,
        "available": available,
        "sold": sold,
        "pending": pending,
        "total_leads": total_leads,
        "new_leads": new_leads,
        "contacted": contacted,
        "converted": converted,
        "messages": messages,
        "new_messages": new_messages,
        "leads_last_24h": leads_last_24h
    }

@api_router.get("/admin/insights")
async def get_admin_insights(current_user=Depends(get_current_user)):
    since_30d = (datetime.now(timezone.utc) - timedelta(days=30)).isoformat()
    since_7d = (datetime.now(timezone.utc) - timedelta(days=7)).isoformat()

    top_vehicle_views = await db.visitor_events.aggregate([
        {"$match": {"event_type": "vehicle_view", "created_at": {"$gte": since_30d}, "vehicle_title": {"$ne": ""}}},
        {"$group": {"_id": "$vehicle_title", "views": {"$sum": 1}, "vehicle_id": {"$first": "$vehicle_id"}}},
        {"$sort": {"views": -1}},
        {"$limit": 10},
    ]).to_list(10)

    high_intent_sessions = await db.visitor_events.aggregate([
        {"$match": {"created_at": {"$gte": since_7d}, "session_id": {"$ne": ""}}},
        {"$sort": {"created_at": 1}},
        {"$group": {
            "_id": "$session_id",
            "events": {"$sum": 1},
            "vehicle_views": {"$sum": {"$cond": [{"$eq": ["$event_type", "vehicle_view"]}, 1, 0]}},
            "lead_submissions": {"$sum": {"$cond": [{"$eq": ["$event_type", "lead_submitted"]}, 1, 0]}},
            "last_vehicle": {"$last": "$vehicle_title"},
            "last_page": {"$last": "$page"},
            "last_seen": {"$last": "$created_at"},
        }},
        {"$match": {"lead_submissions": 0, "vehicle_views": {"$gte": 2}, "events": {"$gte": 3}}},
        {"$sort": {"events": -1, "last_seen": -1}},
        {"$limit": 30},
    ]).to_list(30)

    return {
        "top_vehicle_views": [
            {"vehicle_title": row.get("_id"), "vehicle_id": row.get("vehicle_id"), "views": row.get("views", 0)}
            for row in top_vehicle_views
        ],
        "high_intent_sessions": [
            {
                "session_id": row.get("_id"),
                "events": row.get("events", 0),
                "vehicle_views": row.get("vehicle_views", 0),
                "last_vehicle": row.get("last_vehicle", ""),
                "last_page": row.get("last_page", ""),
                "last_seen": row.get("last_seen", ""),
            }
            for row in high_intent_sessions
        ],
    }

# ─── App Setup ───────────────────────────────────────────────────────────────

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get("CORS_ORIGINS", "*").split(","),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
