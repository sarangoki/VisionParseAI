"""
Document model — stores uploaded file metadata and OCR results.
"""

from sqlalchemy import Column, Integer, String, Text, Float, DateTime, ForeignKey
from sqlalchemy.sql import func
from database import Base


class Document(Base):
    __tablename__ = "documents"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)  # nullable for Phase 1 (no auth)

    # File info
    original_filename = Column(String(255), nullable=False)
    stored_filename = Column(String(255), nullable=False)   # UUID-based name
    file_path = Column(String(500), nullable=False)
    file_type = Column(String(10), nullable=False)           # jpg, png, pdf
    file_size = Column(Integer, nullable=False)              # bytes

    # OCR results
    status = Column(String(20), default="pending")           # pending | processing | completed | failed
    extracted_text = Column(Text, default="")
    structured_data = Column(Text, default="{}")             # JSON: headings, paragraphs, tables
    confidence_score = Column(Float, default=0.0)
    entities_json = Column(Text, default="[]")               # detected entities
    word_count = Column(Integer, default=0)
    error_message = Column(String(500), nullable=True)

    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    processed_at = Column(DateTime(timezone=True), nullable=True)

    def to_dict(self):
        """Convert model to dictionary for API responses."""
        return {
            "id": self.id,
            "user_id": self.user_id,
            "original_filename": self.original_filename,
            "stored_filename": self.stored_filename,
            "file_type": self.file_type,
            "file_size": self.file_size,
            "status": self.status,
            "extracted_text": self.extracted_text,
            "structured_data": self.structured_data,
            "confidence_score": self.confidence_score,
            "entities_json": self.entities_json,
            "word_count": self.word_count,
            "error_message": self.error_message,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "processed_at": self.processed_at.isoformat() if self.processed_at else None,
        }
