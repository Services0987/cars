"""BuyCar Edmonton - Backend API Tests"""
import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

@pytest.fixture(scope="module")
def session():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s

@pytest.fixture(scope="module")
def auth_session(session):
    resp = session.post(f"{BASE_URL}/api/auth/login", json={"email": "admin@buycar.ca", "password": "BuyCar2024!"})
    assert resp.status_code == 200, f"Admin login failed: {resp.text}"
    return session

# Health
def test_api_root(session):
    resp = session.get(f"{BASE_URL}/api/")
    assert resp.status_code == 200
    print("API root OK")

# Auth
def test_admin_login(session):
    resp = session.post(f"{BASE_URL}/api/auth/login", json={"email": "admin@buycar.ca", "password": "BuyCar2024!"})
    assert resp.status_code == 200
    data = resp.json()
    assert data["role"] == "admin"
    print("Admin login OK")

def test_admin_login_wrong_password(session):
    resp = session.post(f"{BASE_URL}/api/auth/login", json={"email": "admin@buycar.ca", "password": "wrong"})
    assert resp.status_code == 401
    print("Wrong password rejected OK")

def test_auth_me(auth_session):
    resp = auth_session.get(f"{BASE_URL}/api/auth/me")
    assert resp.status_code == 200
    data = resp.json()
    assert data["email"] == "admin@buycar.ca"
    print("Auth me OK")

# Vehicles
def test_get_vehicles(session):
    resp = session.get(f"{BASE_URL}/api/vehicles")
    assert resp.status_code == 200
    data = resp.json()
    assert "vehicles" in data
    assert data["total"] >= 8
    print(f"Get vehicles OK: {data['total']} vehicles")

def test_get_vehicles_featured(session):
    resp = session.get(f"{BASE_URL}/api/vehicles?featured=true")
    assert resp.status_code == 200
    data = resp.json()
    assert len(data["vehicles"]) > 0
    print(f"Featured vehicles: {len(data['vehicles'])}")

def test_get_vehicles_search(session):
    resp = session.get(f"{BASE_URL}/api/vehicles?search=Toyota")
    assert resp.status_code == 200
    data = resp.json()
    assert data["total"] >= 1
    print(f"Search Toyota: {data['total']} results")

def test_get_vehicles_filter_make(session):
    resp = session.get(f"{BASE_URL}/api/vehicles?make=Ford")
    assert resp.status_code == 200
    data = resp.json()
    assert data["total"] >= 1
    print(f"Filter Ford: {data['total']} results")

def test_get_vehicle_detail(session):
    # Get first vehicle id
    resp = session.get(f"{BASE_URL}/api/vehicles?limit=1")
    assert resp.status_code == 200
    vehicles = resp.json()["vehicles"]
    assert len(vehicles) > 0
    vid = vehicles[0]["id"]
    
    resp2 = session.get(f"{BASE_URL}/api/vehicles/{vid}")
    assert resp2.status_code == 200
    v = resp2.json()
    assert v["id"] == vid
    print(f"Vehicle detail OK: {v['title']}")

def test_create_vehicle(auth_session):
    payload = {
        "title": "TEST_2023 Test Car",
        "make": "TEST_Make", "model": "TEST_Model", "year": 2023,
        "price": 25000.0, "condition": "used", "body_type": "Sedan",
        "color": "Black", "transmission": "Automatic", "fuel_type": "Gasoline",
        "engine": "2.0L", "description": "Test vehicle", "features": [], "images": [],
        "status": "available", "is_featured": False, "vin": "", "stock_number": "TEST-001"
    }
    resp = auth_session.post(f"{BASE_URL}/api/vehicles", json=payload)
    assert resp.status_code == 200
    data = resp.json()
    assert "id" in data
    assert data["make"] == "TEST_Make"
    print(f"Create vehicle OK: {data['id']}")
    return data["id"]

# Leads
def test_create_lead(session):
    payload = {
        "name": "TEST_John Doe",
        "email": "test_john@example.com",
        "phone": "780-555-1234",
        "inquiry_type": "purchase",
        "message": "Interested in buying"
    }
    resp = session.post(f"{BASE_URL}/api/leads", json=payload)
    assert resp.status_code == 200
    data = resp.json()
    assert data["name"] == "TEST_John Doe"
    assert "id" in data
    print(f"Create lead OK: {data['id']}")

def test_get_leads(auth_session):
    resp = auth_session.get(f"{BASE_URL}/api/leads")
    assert resp.status_code == 200
    leads = resp.json()
    assert isinstance(leads, list)
    print(f"Get leads OK: {len(leads)} leads")

def test_leads_unauthenticated(session):
    # Fresh session without auth
    s = requests.Session()
    resp = s.get(f"{BASE_URL}/api/leads")
    assert resp.status_code == 401
    print("Leads unauthenticated rejected OK")

# Contact
def test_create_contact(session):
    payload = {
        "name": "TEST_Jane Contact",
        "email": "test_jane@example.com",
        "phone": "780-555-5678",
        "subject": "General Inquiry",
        "message": "I have a question about financing"
    }
    resp = session.post(f"{BASE_URL}/api/contact", json=payload)
    assert resp.status_code == 200
    data = resp.json()
    assert data["name"] == "TEST_Jane Contact"
    print(f"Create contact OK: {data['id']}")

def test_get_contacts(auth_session):
    resp = auth_session.get(f"{BASE_URL}/api/contact")
    assert resp.status_code == 200
    msgs = resp.json()
    assert isinstance(msgs, list)
    print(f"Get contacts OK: {len(msgs)} messages")

# Admin stats
def test_admin_stats(auth_session):
    resp = auth_session.get(f"{BASE_URL}/api/admin/stats")
    assert resp.status_code == 200
    data = resp.json()
    assert "total_vehicles" in data
    assert "total_leads" in data
    assert data["total_vehicles"] >= 8
    print(f"Admin stats OK: {data}")
