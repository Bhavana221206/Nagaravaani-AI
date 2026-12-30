

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sqlalchemy import create_engine, Column, Integer, String, Float
from sqlalchemy.orm import declarative_base, sessionmaker
from datetime import datetime

# Application
app = FastAPI(
    title="Nagaravaani AI",
    description="AI-Powered Civic Intelligence Platform",
    version="1.0.0"
)

# Allow frontend to communicate with backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"]
)

# Database configuration
DATABASE_URL = "sqlite:///./nagaravaani.db"

engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False}
)

SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine
)

Base = declarative_base()


# Complaint database table
class Complaint(Base):
    __tablename__ = "complaints"

    id = Column(Integer, primary_key=True, index=True)
    complaint_id = Column(String, unique=True, index=True)
    category = Column(String)
    description = Column(String)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    department = Column(String)
    status = Column(String, default="Submitted")


Base.metadata.create_all(bind=engine)


# Citizen complaint input
class ComplaintRequest(BaseModel):
    category: str
    description: str
    latitude: float | None = None
    longitude: float | None = None


# AI Department Classification
def classify_complaint(description, category=""):

    category = category.lower().strip()
    text = description.lower().strip()

    category_departments = {
        "garbage": "Sanitation Department",
        "road damage": "Roads and Engineering Department",
        "road": "Roads and Engineering Department",
        "drainage": "Drainage Department",
        "streetlight": "Electrical Department",
        "water leakage": "Water Supply Department",
        "water": "Water Supply Department",
        "other": "Municipal General Department"
    }

    # First assign department using selected category
    if category in category_departments and category != "other":
        return category_departments[category]

    # Then check the complaint description
    keywords = {
        "Sanitation Department": [
            "garbage", "trash", "waste", "dustbin",
            "rubbish", "litter", "cleaning"
        ],
        "Roads and Engineering Department": [
            "pothole", "damaged road", "broken road",
            "footpath", "road damage", "road repair"
        ],
        "Drainage Department": [
            "drainage", "drain", "sewage",
            "blocked drain", "overflow"
        ],
        "Electrical Department": [
            "streetlight", "street light",
            "electric pole", "dark street", "lighting"
        ],
        "Water Supply Department": [
            "water leakage", "water leak",
            "no water", "pipe leak", "drinking water"
        ],
        "Public Health Department": [
            "mosquito", "fever", "unhygienic",
            "health hazard", "stagnant water"
        ],
        "Town Planning Department": [
            "illegal construction", "building permission",
            "unauthorized building"
        ],
        "Parks and Horticulture Department": [
            "park", "tree", "garden", "broken bench"
        ]
    }

    for department, words in keywords.items():
        if any(word in text for word in words):
            return department

    return "Municipal General Department"


# AI Priority Detection
def detect_priority(description):

    text = description.lower()

    urgent_words = [
        "emergency", "danger", "accident",
        "overflow", "collapsed", "fire",
        "hazard", "urgent"
    ]

    if any(word in text for word in urgent_words):
        return "High"

    return "Normal"


# Home API
@app.get("/")
def home():
    return {
        "message": "Welcome to Nagaravaani AI!",
        "status": "Backend is running successfully"
    }


# Health API
@app.get("/health")
def health():
    return {"status": "healthy"}


# Register Complaint API
@app.post("/complaints")
def register_complaint(data: ComplaintRequest):

    if not data.description.strip():
        raise HTTPException(
            status_code=400,
            detail="Complaint description cannot be empty"
        )

    if not data.category.strip():
        raise HTTPException(
            status_code=400,
            detail="Please select a complaint category"
        )

    department = classify_complaint(
        data.description,
        data.category
    )

    priority = detect_priority(data.description)

    complaint_id = (
        "NVA-" + datetime.now().strftime("%Y%m%d-%H%M%S-%f")
    )

    db = SessionLocal()

    try:
        new_complaint = Complaint(
            complaint_id=complaint_id,
            category=data.category,
            description=data.description,
            latitude=data.latitude,
            longitude=data.longitude,
            department=department,
            status="Submitted"
        )

        db.add(new_complaint)
        db.commit()
        db.refresh(new_complaint)

        return {
            "message": "Complaint registered successfully!",
            "complaint_id": new_complaint.complaint_id,
            "category": new_complaint.category,
            "department": new_complaint.department,
            "priority": priority,
            "status": new_complaint.status
        }

    finally:
        db.close()


# Complaint GPS Hotspots API
# IMPORTANT: Keep this above Track Complaint API
@app.get("/complaints/hotspots")
def get_complaint_hotspots():

    db = SessionLocal()

    try:
        complaints = db.query(Complaint).filter(
            Complaint.latitude.isnot(None),
            Complaint.longitude.isnot(None)
        ).all()

        hotspots = []

        for complaint in complaints:
            hotspots.append({
                "complaint_id": complaint.complaint_id,
                "category": complaint.category,
                "department": complaint.department,
                "latitude": complaint.latitude,
                "longitude": complaint.longitude,
                "status": complaint.status
            })

        return {
            "total_location_complaints": len(hotspots),
            "hotspots": hotspots
        }

    finally:
        db.close()


# Civic Analytics Dashboard API
@app.get("/complaints/analytics")
def complaint_analytics():
    db = SessionLocal()

    try:
        complaints = db.query(Complaint).all()

        department_counts = {}
        category_counts = {}
        high_priority = 0

        for c in complaints:
            department_counts[c.department] = (
                department_counts.get(c.department, 0) + 1
            )

            category_counts[c.category] = (
                category_counts.get(c.category, 0) + 1
            )

            if detect_priority(c.description) == "High":
                high_priority += 1

        return {
            "total_complaints": len(complaints),
            "high_priority_complaints": high_priority,
            "department_wise": department_counts,
            "category_wise": category_counts
        }

    finally:
        db.close()


# Track Complaint API
@app.get("/complaints/{complaint_id}")
def track_complaint(complaint_id: str):

    db = SessionLocal()

    try:
        complaint = db.query(Complaint).filter(
            Complaint.complaint_id == complaint_id
        ).first()

        if complaint is None:
            raise HTTPException(
                status_code=404,
                detail="Complaint not found"
            )

        return {
            "complaint_id": complaint.complaint_id,
            "category": complaint.category,
            "description": complaint.description,
            "department": complaint.department,
            "status": complaint.status,
            "latitude": complaint.latitude,
            "longitude": complaint.longitude
        }

    finally:
        db.close()
