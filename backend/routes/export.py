"""
Export route — download extracted text in various formats.
Supports TXT, PDF, DOCX, and JSON.
"""

import json
import os
import tempfile
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from database import get_db
from models.document import Document
from services.export_service import generate_txt, generate_pdf, generate_docx, generate_json

router = APIRouter(prefix="/api/export", tags=["export"])


@router.get("/{doc_id}")
def export_document(
    doc_id: int,
    format: str = Query("txt", description="Export format: txt, pdf, docx, json"),
    db: Session = Depends(get_db),
):
    """
    Export a document's extracted text in the specified format.
    """
    doc = db.query(Document).filter(Document.id == doc_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")

    if doc.status != "completed":
        raise HTTPException(status_code=400, detail="Document OCR not completed yet")

    format = format.lower()
    base_name = os.path.splitext(doc.original_filename)[0]

    try:
        structured = json.loads(doc.structured_data) if doc.structured_data else {}
    except json.JSONDecodeError:
        structured = {}

    if format == "txt":
        file_path = generate_txt(doc.extracted_text, base_name)
        media_type = "text/plain"
        filename = f"{base_name}.txt"

    elif format == "pdf":
        file_path = generate_pdf(doc.extracted_text, base_name)
        media_type = "application/pdf"
        filename = f"{base_name}.pdf"

    elif format == "docx":
        file_path = generate_docx(doc.extracted_text, base_name, structured)
        media_type = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        filename = f"{base_name}.docx"

    elif format == "json":
        file_path = generate_json(doc, structured)
        media_type = "application/json"
        filename = f"{base_name}.json"

    else:
        raise HTTPException(status_code=400, detail=f"Unsupported format: {format}. Use txt, pdf, docx, or json.")

    return FileResponse(
        path=file_path,
        media_type=media_type,
        filename=filename,
    )
