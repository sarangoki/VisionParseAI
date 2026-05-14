"""
OCR route — check OCR status and retrieve results.
Clients poll this endpoint after uploading a file.
"""

import json
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
from models.document import Document

router = APIRouter(prefix="/api/ocr", tags=["ocr"])


@router.get("/status/{doc_id}")
def get_ocr_status(doc_id: int, db: Session = Depends(get_db)):
    """
    Get the current processing status of a document.
    Clients poll this endpoint until status is 'completed' or 'failed'.
    """
    doc = db.query(Document).filter(Document.id == doc_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")

    return {
        "success": True,
        "data": {
            "doc_id": doc.id,
            "status": doc.status,
            "filename": doc.original_filename,
            "error_message": doc.error_message,
        }
    }


@router.get("/result/{doc_id}")
def get_ocr_result(doc_id: int, db: Session = Depends(get_db)):
    """
    Get the full OCR result for a completed document.
    Returns extracted text, structured data, confidence, and stats.
    """
    doc = db.query(Document).filter(Document.id == doc_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")

    if doc.status == "pending" or doc.status == "processing":
        return {
            "success": True,
            "data": {
                "doc_id": doc.id,
                "status": doc.status,
                "message": "OCR is still processing. Please poll again.",
            }
        }

    if doc.status == "failed":
        raise HTTPException(
            status_code=500,
            detail=f"OCR processing failed: {doc.error_message or 'Unknown error'}"
        )

    # Parse structured data JSON
    try:
        structured = json.loads(doc.structured_data) if doc.structured_data else {}
    except json.JSONDecodeError:
        structured = {}

    # Parse entities JSON
    try:
        entities = json.loads(doc.entities_json) if doc.entities_json else []
    except json.JSONDecodeError:
        entities = []

    return {
        "success": True,
        "data": {
            "doc_id": doc.id,
            "status": doc.status,
            "filename": doc.original_filename,
            "file_type": doc.file_type,
            "file_size": doc.file_size,
            "extracted_text": doc.extracted_text,
            "structured_data": structured,
            "confidence_score": doc.confidence_score,
            "word_count": doc.word_count,
            "entities": entities,
            "created_at": doc.created_at.isoformat() if doc.created_at else None,
            "processed_at": doc.processed_at.isoformat() if doc.processed_at else None,
        }
    }
