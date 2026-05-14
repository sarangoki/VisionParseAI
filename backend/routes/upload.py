"""
Upload route — handles file upload with validation.
Uses UUID-based naming and starts background OCR processing.
"""

import os
import json
from datetime import datetime
from fastapi import APIRouter, UploadFile, File, BackgroundTasks, Depends
from sqlalchemy.orm import Session
from database import get_db
from models.document import Document
from services.ocr_service import process_file
from services.text_processor import process_text
from utils.file_validator import validate_file, validate_file_size, generate_stored_filename
from utils.logger import upload_logger, ocr_logger
from config import settings

router = APIRouter(prefix="/api", tags=["upload"])

# Ensure upload directory exists
os.makedirs(settings.UPLOAD_DIR, exist_ok=True)


def run_ocr_background(doc_id: int, file_path: str, db_url: str):
    """
    Background task: runs OCR on the uploaded file.
    Updates the document record with results or error.
    
    This runs in a separate thread, so we create a new DB session.
    """
    from database import SessionLocal

    db = SessionLocal()
    try:
        doc = db.query(Document).filter(Document.id == doc_id).first()
        if not doc:
            ocr_logger.error(f"Document {doc_id} not found for OCR processing")
            return

        # Mark as processing
        doc.status = "processing"
        db.commit()
        ocr_logger.info(f"OCR started for doc_id={doc_id}: {doc.original_filename}")

        # Run OCR
        ocr_result = process_file(file_path)

        # Run text processing
        structured = process_text(ocr_result["text"])

        # Update document with results
        doc.extracted_text = structured["cleaned_text"]
        doc.structured_data = json.dumps(structured)
        doc.confidence_score = ocr_result["confidence"]
        doc.word_count = ocr_result["word_count"]
        doc.status = "completed"
        doc.processed_at = datetime.utcnow()
        db.commit()

        ocr_logger.info(
            f"OCR completed for doc_id={doc_id}: "
            f"{ocr_result['word_count']} words, "
            f"{ocr_result['confidence']}% confidence"
        )

    except Exception as e:
        ocr_logger.error(f"OCR failed for doc_id={doc_id}: {e}")
        try:
            doc = db.query(Document).filter(Document.id == doc_id).first()
            if doc:
                doc.status = "failed"
                doc.error_message = str(e)[:500]
                db.commit()
        except Exception:
            pass
    finally:
        db.close()


@router.post("/upload")
async def upload_file(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
):
    """
    Upload a file for OCR processing.
    
    Flow:
    1. Validate file (type, size)
    2. Save with UUID filename
    3. Create document record (status='pending')
    4. Start background OCR task
    5. Return doc_id immediately
    """
    # Step 1: Validate
    file_info = validate_file(file)
    file_size = await validate_file_size(file)

    # Step 2: Save file with UUID name
    stored_name = generate_stored_filename(file.filename)
    file_path = os.path.join(settings.UPLOAD_DIR, stored_name)

    content = await file.read()
    with open(file_path, "wb") as f:
        f.write(content)

    upload_logger.info(f"File saved: {file.filename} → {stored_name} ({file_size / 1024:.1f}KB)")

    # Step 3: Create document record
    doc = Document(
        original_filename=file.filename,
        stored_filename=stored_name,
        file_path=file_path,
        file_type=file_info["extension"],
        file_size=file_size,
        status="pending",
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)

    upload_logger.info(f"Document created: doc_id={doc.id}")

    # Step 4: Start background OCR
    background_tasks.add_task(run_ocr_background, doc.id, file_path, settings.DATABASE_URL)

    # Step 5: Return immediately
    return {
        "success": True,
        "message": "File uploaded successfully. OCR processing started.",
        "data": {
            "doc_id": doc.id,
            "filename": file.filename,
            "file_type": file_info["extension"],
            "file_size": file_size,
            "status": "pending",
        }
    }


@router.post("/upload/multiple")
async def upload_multiple_files(
    background_tasks: BackgroundTasks,
    files: list[UploadFile] = File(...),
    db: Session = Depends(get_db),
):
    """Upload multiple files at once. Each gets its own background OCR task."""
    results = []

    for file in files:
        try:
            file_info = validate_file(file)
            file_size = await validate_file_size(file)

            stored_name = generate_stored_filename(file.filename)
            file_path = os.path.join(settings.UPLOAD_DIR, stored_name)

            content = await file.read()
            with open(file_path, "wb") as f:
                f.write(content)

            doc = Document(
                original_filename=file.filename,
                stored_filename=stored_name,
                file_path=file_path,
                file_type=file_info["extension"],
                file_size=file_size,
                status="pending",
            )
            db.add(doc)
            db.commit()
            db.refresh(doc)

            background_tasks.add_task(run_ocr_background, doc.id, file_path, settings.DATABASE_URL)

            results.append({
                "doc_id": doc.id,
                "filename": file.filename,
                "status": "pending",
                "success": True,
            })

        except Exception as e:
            results.append({
                "filename": file.filename,
                "status": "failed",
                "error": str(e),
                "success": False,
            })

    return {
        "success": True,
        "message": f"Uploaded {len(results)} file(s)",
        "data": results,
    }
