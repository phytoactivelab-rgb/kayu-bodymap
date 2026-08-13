import os
import secrets
from fastapi import FastAPI, Request, HTTPException, Response, Depends, Header
from fastapi.responses import HTMLResponse, StreamingResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
from pydantic import BaseModel, EmailStr, Field
from typing import List, Optional
import database

# Initialize DB
database.init_db()

app = FastAPI(title="KAYU Cream Itch Questionnaire API")

# Mount static files & templates
app.mount("/static", StaticFiles(directory="static"), name="static")
templates = Jinja2Templates(directory="templates")

# Admin password (can be overridden via environment variable)
ADMIN_PASSWORD = os.getenv("ADMIN_PASSWORD", "kayu2026")
ADMIN_SESSION_TOKEN = os.getenv("ADMIN_TOKEN", secrets.token_hex(16))

class PinItem(BaseModel):
    view: str  # 'front' or 'back'
    x: float   # relative % x coordinate (0 to 100)
    y: float   # relative % y coordinate (0 to 100)
    region: Optional[str] = "Unspecified"

class QuestionnaireSubmission(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    email: str = Field(..., min_length=3, max_length=150)
    gender: str
    age_range: str
    pins: List[PinItem]

class AdminLoginRequest(BaseModel):
    password: str

@app.get("/", response_class=HTMLResponse)
async def serve_questionnaire(request: Request):
    return templates.TemplateResponse(request=request, name="index.html")

@app.get("/admin", response_class=HTMLResponse)
async def serve_admin_dashboard(request: Request):
    return templates.TemplateResponse(request=request, name="admin.html")

@app.post("/api/submit")
async def submit_questionnaire(data: QuestionnaireSubmission):
    if not data.name or not data.email:
        raise HTTPException(status_code=400, detail="กรุณากรอกชื่อและอีเมล")
    
    if not data.gender or not data.age_range:
        raise HTTPException(status_code=400, detail="กรุณาเลือกเพศและช่วงอายุ")
        
    if len(data.pins) < 1 or len(data.pins) > 3:
        raise HTTPException(status_code=400, detail="กรุณาเลือกจุดที่คันบนแผนที่รูปคนอย่างน้อย 1 จุด และไม่เกิน 3 จุด")
        
    pins_list = [pin.model_dump() for pin in data.pins]
    response_id = database.save_response(
        name=data.name,
        email=data.email,
        gender=data.gender,
        age_range=data.age_range,
        pins=pins_list
    )
    
    return {"status": "success", "message": "บันทึกข้อมูลเรียบร้อยแล้ว", "id": response_id}

@app.post("/api/admin/login")
async def admin_login(data: AdminLoginRequest):
    if data.password == ADMIN_PASSWORD:
        return {"status": "success", "token": ADMIN_SESSION_TOKEN}
    else:
        raise HTTPException(status_code=401, detail="รหัสผ่านผู้ดูแลไม่ถูกต้อง")

def verify_admin(authorization: Optional[str] = Header(None)):
    if not authorization or authorization != f"Bearer {ADMIN_SESSION_TOKEN}":
        # Allow checking simple auth in headers
        raise HTTPException(status_code=401, detail="Unauthorized")

@app.get("/api/admin/analytics")
async def get_admin_analytics(authorization: Optional[str] = Header(None)):
    if not authorization or authorization.replace("Bearer ", "") != ADMIN_SESSION_TOKEN:
        raise HTTPException(status_code=401, detail="Unauthorized admin access")
    
    analytics = database.get_analytics()
    return analytics

@app.get("/api/admin/export")
async def export_admin_csv(token: Optional[str] = None):
    if not token or token != ADMIN_SESSION_TOKEN:
        raise HTTPException(status_code=401, detail="Unauthorized admin export")
        
    csv_data = database.export_csv_data()
    return StreamingResponse(
        iter([csv_data]),
        media_type="text/csv; charset=utf-8-sig",
        headers={"Content-Disposition": "attachment; filename=kayu_questionnaire_responses.csv"}
    )

@app.post("/api/admin/reset")
async def reset_admin_data(authorization: Optional[str] = Header(None)):
    if not authorization or authorization.replace("Bearer ", "") != ADMIN_SESSION_TOKEN:
        raise HTTPException(status_code=401, detail="Unauthorized admin reset")
        
    database.clear_all_responses()
    return {"status": "success", "message": "ลบข้อมูลทั้งหมดเรียบร้อยแล้ว"}

