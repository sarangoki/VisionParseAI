"""
VisionParse AI — FastAPI Application Entry Point

Sets up:
- CORS (configured for frontend origin)
- Global error handlers
- Router registration
- Database initialization
"""

import os
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from config import settings
from database import init_db
from middleware.error_handler import (
    global_exception_handler,
    http_exception_handler,
    file_validation_exception_handler,
)
from utils.file_validator import FileValidationError
from utils.logger import logger

# Import all routers
from routes.upload import router as upload_router
from routes.ocr import router as ocr_router
from routes.history import router as history_router
from routes.export import router as export_router
from routes.auth import router as auth_router


# ============================================
# Create FastAPI App
# ============================================
app = FastAPI(
    title="VisionParse AI",
    description="Intelligent OCR web application with text extraction, processing, and AI features",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)


# ============================================
# CORS Configuration
# ============================================
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        settings.FRONTEND_URL,
        "http://localhost:5173",
        "http://localhost:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ============================================
# Global Error Handlers
# ============================================
app.add_exception_handler(Exception, global_exception_handler)
app.add_exception_handler(HTTPException, http_exception_handler)
app.add_exception_handler(FileValidationError, file_validation_exception_handler)


# ============================================
# Register Routers
# ============================================
app.include_router(upload_router)
app.include_router(ocr_router)
app.include_router(history_router)
app.include_router(export_router)
app.include_router(auth_router)


# ============================================
# Serve uploaded files (for image preview)
# ============================================
os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=settings.UPLOAD_DIR), name="uploads")


# ============================================
# Startup Event
# ============================================
@app.on_event("startup")
def on_startup():
    """Initialize database tables on app start."""
    init_db()
    logger.info("=" * 60)
    logger.info("  VisionParse AI — Server Started")
    logger.info(f"  API Docs: http://{settings.HOST}:{settings.PORT}/docs")
    logger.info(f"  Frontend: {settings.FRONTEND_URL}")
    logger.info(f"  Debug: {settings.DEBUG}")
    logger.info("=" * 60)


# ============================================
# Health Check
# ============================================
@app.get("/api/health")
def health_check():
    return {
        "success": True,
        "message": "VisionParse AI is running",
        "version": "1.0.0",
    }


# ============================================
# AI Features Endpoint (Phase 3)
# ============================================
@app.post("/api/ai/process/{doc_id}")
def process_ai(doc_id: int):
    """Run AI features on a completed document."""
    import json
    from database import SessionLocal
    from models.document import Document
    from services.ai_service import process_ai_features

    db = SessionLocal()
    try:
        doc = db.query(Document).filter(Document.id == doc_id).first()
        if not doc:
            raise HTTPException(status_code=404, detail="Document not found")
        if doc.status != "completed":
            raise HTTPException(status_code=400, detail="OCR not completed yet")

        # Run AI processing
        ai_result = process_ai_features(doc.extracted_text)

        # Save entities to document
        doc.entities_json = json.dumps(ai_result["entities"])
        db.commit()

        return {
            "success": True,
            "data": ai_result,
        }
    finally:
        db.close()
