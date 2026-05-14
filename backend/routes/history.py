"""
History route — paginated list of processed documents.
"""

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import desc
from database import get_db
from models.document import Document

router = APIRouter(prefix="/api", tags=["history"])


@router.get("/history")
def get_history(
    page: int = Query(1, ge=1, description="Page number"),
    limit: int = Query(10, ge=1, le=50, description="Items per page"),
    db: Session = Depends(get_db),
):
    """
    Get paginated history of all documents.
    Supports ?page=1&limit=10 query parameters.
    """
    # Calculate offset
    offset = (page - 1) * limit

    # Get total count
    total = db.query(Document).count()

    # Get paginated results, newest first
    documents = (
        db.query(Document)
        .order_by(desc(Document.created_at))
        .offset(offset)
        .limit(limit)
        .all()
    )

    return {
        "success": True,
        "data": {
            "documents": [doc.to_dict() for doc in documents],
            "pagination": {
                "page": page,
                "limit": limit,
                "total": total,
                "total_pages": (total + limit - 1) // limit,
                "has_next": offset + limit < total,
                "has_prev": page > 1,
            }
        }
    }


@router.delete("/history/{doc_id}")
def delete_document(doc_id: int, db: Session = Depends(get_db)):
    """Delete a document and its data."""
    import os
    doc = db.query(Document).filter(Document.id == doc_id).first()
    if not doc:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Document not found")

    # Delete file from disk
    if doc.file_path and os.path.exists(doc.file_path):
        os.remove(doc.file_path)

    db.delete(doc)
    db.commit()

    return {"success": True, "message": "Document deleted"}
