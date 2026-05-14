"""
Structured logging utility.
Logs file uploads, OCR start/completion, and errors with timestamps.
"""

import logging
import sys
from datetime import datetime


def setup_logger(name: str = "visionparse") -> logging.Logger:
    """Create a structured logger with console output."""
    logger = logging.getLogger(name)

    # Avoid duplicate handlers if called multiple times
    if logger.handlers:
        return logger

    logger.setLevel(logging.DEBUG)

    # Console handler with structured format
    handler = logging.StreamHandler(sys.stdout)
    handler.setLevel(logging.DEBUG)

    # Structured format: [TIMESTAMP] [LEVEL] [MODULE] message
    formatter = logging.Formatter(
        "[%(asctime)s] [%(levelname)-8s] [%(name)-20s] %(message)s",
        datefmt="%Y-%m-%d %H:%M:%S"
    )
    handler.setFormatter(formatter)
    logger.addHandler(handler)

    return logger


# Pre-configured loggers for different modules
logger = setup_logger("visionparse")
upload_logger = setup_logger("visionparse.upload")
ocr_logger = setup_logger("visionparse.ocr")
auth_logger = setup_logger("visionparse.auth")
