"""
Global error handling middleware.
Returns proper HTTP status codes with meaningful error messages.
"""

from fastapi import Request, HTTPException
from fastapi.responses import JSONResponse
from utils.logger import logger
from utils.file_validator import FileValidationError


async def global_exception_handler(request: Request, exc: Exception):
    """Catch-all handler for unhandled exceptions → 500."""
    logger.error(f"Unhandled error on {request.method} {request.url}: {exc}")
    return JSONResponse(
        status_code=500,
        content={
            "success": False,
            "error": "Internal server error",
            "detail": str(exc) if True else "An unexpected error occurred",  # Toggle for debug
        }
    )


async def http_exception_handler(request: Request, exc: HTTPException):
    """Handle FastAPI HTTP exceptions (401, 403, 404, etc.)."""
    logger.warning(f"HTTP {exc.status_code} on {request.method} {request.url}: {exc.detail}")
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "success": False,
            "error": exc.detail,
        }
    )


async def file_validation_exception_handler(request: Request, exc: FileValidationError):
    """Handle file validation errors (400, 413)."""
    logger.warning(f"File validation failed: {exc.message}")
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "success": False,
            "error": exc.message,
        }
    )
