"""
Text Processor — Detects structure in OCR output.

Detects:
- Headings (short lines, possibly uppercase or title case)
- Paragraphs (consecutive lines of text)
- Tables (lines with consistent spacing/delimiters)
- Cleans up common OCR artifacts
"""

import re
import json


def clean_text(text: str) -> str:
    """Clean common OCR artifacts from extracted text."""
    # Fix multiple spaces
    text = re.sub(r" {2,}", " ", text)
    # Fix multiple newlines
    text = re.sub(r"\n{3,}", "\n\n", text)
    # Remove leading/trailing whitespace per line
    lines = [line.strip() for line in text.split("\n")]
    text = "\n".join(lines)
    # Remove non-printable characters (except newlines/tabs)
    text = re.sub(r"[^\x20-\x7E\n\t]", "", text)
    return text.strip()


def detect_headings(text: str) -> list[dict]:
    """
    Detect potential headings in text.
    Heuristics: short lines (< 80 chars), possibly uppercase or title case,
    followed by longer content.
    """
    lines = text.split("\n")
    headings = []

    for i, line in enumerate(lines):
        line = line.strip()
        if not line:
            continue

        is_heading = False

        # All uppercase short line
        if line.isupper() and len(line) < 80 and len(line.split()) <= 10:
            is_heading = True

        # Title case short line followed by content
        elif (line.istitle() and len(line) < 80 and len(line.split()) <= 10
              and i + 1 < len(lines) and lines[i + 1].strip()):
            is_heading = True

        # Lines ending with a colon (label-style)
        elif line.endswith(":") and len(line) < 60:
            is_heading = True

        # Numbered headings like "1. Introduction" or "Chapter 3"
        elif re.match(r"^(\d+[\.\)]\s|Chapter\s+\d+|Section\s+\d+)", line, re.IGNORECASE):
            is_heading = True

        if is_heading:
            headings.append({
                "text": line,
                "line_number": i + 1,
                "type": "heading"
            })

    return headings


def detect_paragraphs(text: str) -> list[dict]:
    """
    Group consecutive non-empty lines into paragraphs.
    Paragraphs are separated by blank lines.
    """
    paragraphs = []
    current_para = []
    start_line = 1

    for i, line in enumerate(text.split("\n")):
        if line.strip():
            if not current_para:
                start_line = i + 1
            current_para.append(line.strip())
        else:
            if current_para:
                para_text = " ".join(current_para)
                if len(para_text) > 20:  # Skip very short fragments
                    paragraphs.append({
                        "text": para_text,
                        "start_line": start_line,
                        "end_line": i,
                        "word_count": len(para_text.split()),
                        "type": "paragraph"
                    })
                current_para = []

    # Don't forget the last paragraph
    if current_para:
        para_text = " ".join(current_para)
        if len(para_text) > 20:
            paragraphs.append({
                "text": para_text,
                "start_line": start_line,
                "end_line": start_line + len(current_para) - 1,
                "word_count": len(para_text.split()),
                "type": "paragraph"
            })

    return paragraphs


def detect_tables(text: str) -> list[dict]:
    """
    Basic table detection.
    Looks for lines with consistent tab/pipe/multiple-space delimiters.
    """
    lines = text.split("\n")
    tables = []
    current_table = []
    start_line = 0

    for i, line in enumerate(lines):
        # Detect table-like lines (pipes, tabs, or consistent spacing)
        is_table_line = (
            "|" in line or
            "\t" in line or
            re.match(r".*\s{3,}.*\s{3,}.*", line)  # Multiple columns separated by spaces
        )

        # Separator lines (----, ====, +---+)
        is_separator = bool(re.match(r"^[\s\-\+=\|]+$", line))

        if (is_table_line or is_separator) and line.strip():
            if not current_table:
                start_line = i + 1
            current_table.append(line)
        else:
            if len(current_table) >= 2:  # At least 2 rows = table
                tables.append({
                    "lines": current_table,
                    "start_line": start_line,
                    "end_line": i,
                    "row_count": len(current_table),
                    "type": "table"
                })
            current_table = []

    # Handle last table
    if len(current_table) >= 2:
        tables.append({
            "lines": current_table,
            "start_line": start_line,
            "end_line": len(lines),
            "row_count": len(current_table),
            "type": "table"
        })

    return tables


def process_text(raw_text: str) -> dict:
    """
    Full text processing pipeline.
    Returns structured data with cleaned text, headings, paragraphs, and tables.
    """
    cleaned = clean_text(raw_text)
    headings = detect_headings(cleaned)
    paragraphs = detect_paragraphs(cleaned)
    tables = detect_tables(cleaned)

    structured = {
        "cleaned_text": cleaned,
        "headings": headings,
        "paragraphs": paragraphs,
        "tables": tables,
        "stats": {
            "heading_count": len(headings),
            "paragraph_count": len(paragraphs),
            "table_count": len(tables),
            "character_count": len(cleaned),
            "word_count": len(cleaned.split()),
            "line_count": len(cleaned.split("\n")),
        }
    }

    return structured
