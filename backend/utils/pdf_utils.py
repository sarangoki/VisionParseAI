"""
PDF utility — converts PDF pages to images for OCR processing.
Requires Poppler to be installed on the system.
"""

import os
import tempfile
from PIL import Image
from utils.logger import ocr_logger

try:
    from pdf2image import convert_from_path
    PDF_SUPPORT = True
except ImportError:
    PDF_SUPPORT = False
    ocr_logger.warning("pdf2image not available — PDF support disabled")


def pdf_to_images(pdf_path: str) -> list[Image.Image]:
    """
    Convert each page of a PDF to a PIL Image.
    Returns list of images (one per page).
    """
    if not PDF_SUPPORT:
        raise RuntimeError("PDF support requires pdf2image and Poppler. See README for installation.")

    if not os.path.exists(pdf_path):
        raise FileNotFoundError(f"PDF not found: {pdf_path}")

    ocr_logger.info(f"Converting PDF to images: {pdf_path}")

    try:
        images = convert_from_path(pdf_path, dpi=300)
        ocr_logger.info(f"PDF converted: {len(images)} page(s)")
        return images
    except Exception as e:
        ocr_logger.error(f"PDF conversion failed: {e}")
        raise RuntimeError(f"Failed to convert PDF: {str(e)}")
