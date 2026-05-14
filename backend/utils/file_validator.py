"""
File validation utility.
- Checks MIME type against allowed extensions
- Enforces file size limits
- Generates UUID-based filenames to avoid conflicts
"""

import uuid
import os
from fastapi import UploadFile
from config import settings
from utils.logger import upload_logger


# MIME type mapping for allowed file types
MIME_MAP = {
    "jpg": ["image/jpeg"],
    "jpeg": ["image/jpeg"],
    "png": ["image/png"],
    "pdf": ["application/pdf"],
}


class FileValidationError(Exception):
    """Custom exception for file validation failures."""
    def __init__(self, message: str, status_code: int = 400):
        self.message = message
        self.status_code = status_code
        super().__init__(self.message)


def validate_file(file: UploadFile) -> dict:
    """
    Validate an uploaded file.
    Returns dict with file info if valid, raises FileValidationError if not.
    """
    # Check if file exists
    if not file or not file.filename:
        raise FileValidationError("No file provided", 400)

    # Extract and validate extension
    filename = file.filename.lower()
    ext = filename.rsplit(".", 1)[-1] if "." in filename else ""

    if ext not in settings.ALLOWED_EXTENSIONS:
        raise FileValidationError(
            f"File type '.{ext}' not allowed. Allowed: {', '.join(settings.ALLOWED_EXTENSIONS)}",
            400
        )

    # Validate MIME type
    content_type = file.content_type or ""
    allowed_mimes = MIME_MAP.get(ext, [])
    if allowed_mimes and content_type not in allowed_mimes:
        upload_logger.warning(f"MIME mismatch: expected {allowed_mimes}, got {content_type} for {filename}")
        # Still allow — some browsers send wrong MIME types

    upload_logger.info(f"File validated: {filename} ({content_type})")

    return {
        "original_filename": file.filename,
        "extension": ext,
        "content_type": content_type,
    }


def generate_stored_filename(original_filename: str) -> str:
    """
    Generate a UUID-based filename to prevent conflicts.
    Example: 'invoice.pdf' → 'a1b2c3d4-e5f6-7890-abcd-ef1234567890.pdf'
    """
    ext = original_filename.rsplit(".", 1)[-1] if "." in original_filename else "bin"
    return f"{uuid.uuid4()}.{ext}"


async def validate_file_size(file: UploadFile) -> int:
    """
    Read file content and check against size limit.
    Returns file size in bytes.
    Raises FileValidationError if too large.
    """
    content = await file.read()
    size = len(content)

    if size > settings.MAX_FILE_SIZE_BYTES:
        raise FileValidationError(
            f"File too large ({size / 1024 / 1024:.1f}MB). Max allowed: {settings.MAX_FILE_SIZE_MB}MB",
            413
        )

    # Reset file position for further reads
    await file.seek(0)

    upload_logger.info(f"File size OK: {size / 1024:.1f}KB")
    return size
