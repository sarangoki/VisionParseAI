"""
OCR Service — Tesseract OCR with OpenCV image preprocessing.

Preprocessing pipeline:
1. Convert to grayscale
2. Apply Gaussian blur (denoise)
3. Apply adaptive thresholding
4. Improve contrast (CLAHE)

This dramatically improves OCR accuracy, especially for scanned documents.
"""

import os
import numpy as np
from PIL import Image
import pytesseract
import cv2
from config import settings
from utils.logger import ocr_logger
from utils.pdf_utils import pdf_to_images

# Configure Tesseract path if set in .env
if settings.TESSERACT_PATH:
    pytesseract.pytesseract.tesseract_cmd = settings.TESSERACT_PATH


def preprocess_image(image: Image.Image) -> Image.Image:
    """
    Apply preprocessing to improve OCR accuracy.
    Steps: grayscale → denoise → contrast enhancement → thresholding
    """
    # Convert PIL Image to OpenCV format (numpy array)
    img_array = np.array(image)

    # Step 1: Convert to grayscale
    if len(img_array.shape) == 3:
        gray = cv2.cvtColor(img_array, cv2.COLOR_RGB2GRAY)
    else:
        gray = img_array

    # Step 2: Remove noise with Gaussian blur
    denoised = cv2.GaussianBlur(gray, (3, 3), 0)

    # Step 3: Improve contrast using CLAHE (Contrast Limited Adaptive Histogram Equalization)
    clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
    enhanced = clahe.apply(denoised)

    # Step 4: Apply adaptive thresholding for cleaner text
    thresh = cv2.adaptiveThreshold(
        enhanced, 255,
        cv2.ADAPTIVE_THRESH_GAUSSIAN_C,
        cv2.THRESH_BINARY,
        11, 2
    )

    # Convert back to PIL Image
    return Image.fromarray(thresh)


def extract_text_from_image(image: Image.Image) -> dict:
    """
    Run OCR on a single image.
    Returns dict with text, confidence, and word-level data.
    """
    # Preprocess for better accuracy
    processed = preprocess_image(image)

    # Get detailed OCR data (word-level with confidence)
    ocr_data = pytesseract.image_to_data(processed, output_type=pytesseract.Output.DICT)

    # Extract text
    full_text = pytesseract.image_to_string(processed)

    # Calculate average confidence (only for actual words, confidence > 0)
    confidences = [
        int(conf) for conf, text in zip(ocr_data["conf"], ocr_data["text"])
        if int(conf) > 0 and text.strip()
    ]
    avg_confidence = sum(confidences) / len(confidences) if confidences else 0

    # Build word-level data with positions
    words = []
    for i in range(len(ocr_data["text"])):
        word = ocr_data["text"][i].strip()
        conf = int(ocr_data["conf"][i])
        if word and conf > 0:
            words.append({
                "text": word,
                "confidence": conf,
                "x": ocr_data["left"][i],
                "y": ocr_data["top"][i],
                "width": ocr_data["width"][i],
                "height": ocr_data["height"][i],
                "block": ocr_data["block_num"][i],
                "line": ocr_data["line_num"][i],
            })

    return {
        "text": full_text.strip(),
        "confidence": round(avg_confidence, 2),
        "word_count": len(words),
        "words": words,
    }


def process_file(file_path: str) -> dict:
    """
    Process an image or PDF file through OCR.
    PDFs are converted to images first, then each page is processed.
    Returns combined results.
    """
    ext = file_path.rsplit(".", 1)[-1].lower()

    ocr_logger.info(f"Starting OCR processing: {os.path.basename(file_path)} (type: {ext})")

    if ext == "pdf":
        # Convert PDF pages to images
        images = pdf_to_images(file_path)
        ocr_logger.info(f"PDF has {len(images)} page(s)")

        # Process each page
        all_text = []
        all_words = []
        total_confidence = 0

        for i, page_img in enumerate(images):
            ocr_logger.info(f"Processing page {i + 1}/{len(images)}")
            result = extract_text_from_image(page_img)
            all_text.append(f"--- Page {i + 1} ---\n{result['text']}")
            all_words.extend(result["words"])
            total_confidence += result["confidence"]

        combined_text = "\n\n".join(all_text)
        avg_confidence = total_confidence / len(images) if images else 0

        return {
            "text": combined_text,
            "confidence": round(avg_confidence, 2),
            "word_count": len(all_words),
            "words": all_words,
            "pages": len(images),
        }

    else:
        # Process single image
        image = Image.open(file_path)
        result = extract_text_from_image(image)
        result["pages"] = 1
        return result
