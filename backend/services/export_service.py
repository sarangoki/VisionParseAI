"""
Export Service — generates TXT, PDF, DOCX, and JSON files from OCR results.
"""

import os
import json
import tempfile
from fpdf import FPDF
from docx import Document as DocxDocument


def generate_txt(text: str, base_name: str) -> str:
    """Generate a plain text file."""
    path = os.path.join(tempfile.gettempdir(), f"{base_name}.txt")
    with open(path, "w", encoding="utf-8") as f:
        f.write(text)
    return path


def generate_pdf(text: str, base_name: str) -> str:
    """Generate a PDF file from extracted text."""
    path = os.path.join(tempfile.gettempdir(), f"{base_name}.pdf")

    pdf = FPDF()
    pdf.set_auto_page_break(auto=True, margin=15)
    pdf.add_page()

    # Use a built-in font that supports basic characters
    pdf.set_font("Helvetica", size=11)

    # Split text into lines and add to PDF
    for line in text.split("\n"):
        # Encode to latin-1, replacing unsupported chars
        safe_line = line.encode("latin-1", errors="replace").decode("latin-1")
        pdf.cell(0, 6, safe_line, new_x="LMARGIN", new_y="NEXT")

    pdf.output(path)
    return path


def generate_docx(text: str, base_name: str, structured: dict = None) -> str:
    """Generate a DOCX file with basic formatting."""
    path = os.path.join(tempfile.gettempdir(), f"{base_name}.docx")

    doc = DocxDocument()
    doc.add_heading(f"OCR Result: {base_name}", level=1)

    # Add structured content if available
    if structured and "headings" in structured:
        for heading in structured.get("headings", []):
            doc.add_heading(heading["text"], level=2)

    # Add the full extracted text
    doc.add_heading("Extracted Text", level=2)
    for paragraph in text.split("\n\n"):
        if paragraph.strip():
            doc.add_paragraph(paragraph.strip())

    # Add stats if available
    if structured and "stats" in structured:
        doc.add_heading("Statistics", level=2)
        stats = structured["stats"]
        doc.add_paragraph(f"Words: {stats.get('word_count', 'N/A')}")
        doc.add_paragraph(f"Characters: {stats.get('character_count', 'N/A')}")
        doc.add_paragraph(f"Lines: {stats.get('line_count', 'N/A')}")

    doc.save(path)
    return path


def generate_json(doc, structured: dict = None) -> str:
    """Generate a structured JSON export."""
    path = os.path.join(tempfile.gettempdir(), f"ocr_result_{doc.id}.json")

    try:
        entities = json.loads(doc.entities_json) if doc.entities_json else []
    except (json.JSONDecodeError, AttributeError):
        entities = []

    export_data = {
        "document": {
            "id": doc.id,
            "filename": doc.original_filename,
            "file_type": doc.file_type,
            "file_size": doc.file_size,
            "processed_at": doc.processed_at.isoformat() if doc.processed_at else None,
        },
        "ocr_result": {
            "extracted_text": doc.extracted_text,
            "confidence_score": doc.confidence_score,
            "word_count": doc.word_count,
        },
        "structured_data": structured or {},
        "entities": entities,
    }

    with open(path, "w", encoding="utf-8") as f:
        json.dump(export_data, f, indent=2, ensure_ascii=False)

    return path
