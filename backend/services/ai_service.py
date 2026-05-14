"""
AI Service — Smart text processing features.

- Auto-correct common OCR mistakes
- Extractive text summarization
- Keyword extraction
- Entity detection (dates, emails, phone numbers, currency amounts)
- Invoice field detection (total, date, invoice number)
"""

import re
from collections import Counter


# --- Auto-Correct Common OCR Mistakes ---

# Common OCR character substitution errors
OCR_CORRECTIONS = {
    r"\bl\b": "I",       # lowercase L → I (in isolation)
    r"rn": "m",           # 'rn' often misread as 'm'
    r"0(?=[a-zA-Z])": "O",  # zero before letters → O
    r"(?<=[a-zA-Z])0": "O",  # zero after letters → O
    r"1(?=[a-zA-Z]{2,})": "l",  # 1 before words → l
    r"\btbe\b": "the",
    r"\bteh\b": "the",
    r"\bwiht\b": "with",
    r"\bfonn\b": "form",
    r"\bfrorn\b": "from",
    r"\bcould\b": "could",
    r"\bwould\b": "would",
}


def auto_correct(text: str) -> str:
    """Apply common OCR error corrections."""
    corrected = text
    for pattern, replacement in OCR_CORRECTIONS.items():
        corrected = re.sub(pattern, replacement, corrected)
    return corrected


# --- Extractive Summarization ---

def summarize_text(text: str, max_sentences: int = 5) -> str:
    """
    Simple extractive summarization.
    Scores sentences based on word frequency and returns top ones.
    """
    # Split into sentences
    sentences = re.split(r"(?<=[.!?])\s+", text)

    if len(sentences) <= max_sentences:
        return text

    # Calculate word frequencies (ignoring common words)
    stop_words = {
        "the", "a", "an", "is", "are", "was", "were", "in", "on", "at",
        "to", "for", "of", "and", "or", "but", "not", "with", "this",
        "that", "it", "be", "as", "by", "from", "has", "have", "had",
    }

    words = re.findall(r"\b\w+\b", text.lower())
    word_freq = Counter(w for w in words if w not in stop_words and len(w) > 2)

    # Score each sentence
    scored = []
    for i, sentence in enumerate(sentences):
        sentence_words = re.findall(r"\b\w+\b", sentence.lower())
        score = sum(word_freq.get(w, 0) for w in sentence_words)
        # Boost first and last sentences
        if i == 0:
            score *= 1.5
        elif i == len(sentences) - 1:
            score *= 1.2
        scored.append((score, i, sentence))

    # Sort by score, pick top sentences
    scored.sort(reverse=True)
    top = sorted(scored[:max_sentences], key=lambda x: x[1])  # Re-sort by position

    return " ".join(s[2] for s in top)


# --- Keyword Extraction ---

def extract_keywords(text: str, max_keywords: int = 15) -> list[str]:
    """
    Extract keywords based on word frequency.
    Filters out common words and returns most frequent terms.
    """
    stop_words = {
        "the", "a", "an", "is", "are", "was", "were", "in", "on", "at",
        "to", "for", "of", "and", "or", "but", "not", "with", "this",
        "that", "it", "be", "as", "by", "from", "has", "have", "had",
        "been", "will", "can", "do", "does", "did", "would", "could",
        "should", "may", "might", "shall", "its", "than", "other",
    }

    words = re.findall(r"\b[a-zA-Z]{3,}\b", text.lower())
    word_freq = Counter(w for w in words if w not in stop_words)
    return [word for word, _ in word_freq.most_common(max_keywords)]


# --- Entity Detection ---

def detect_entities(text: str) -> list[dict]:
    """
    Detect common entities in text using regex patterns.
    Finds: dates, emails, phone numbers, currency amounts, URLs.
    """
    entities = []

    # Email addresses
    for match in re.finditer(r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b", text):
        entities.append({"type": "email", "value": match.group(), "start": match.start(), "end": match.end()})

    # Dates (various formats)
    date_patterns = [
        r"\b\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\b",          # DD/MM/YYYY or MM-DD-YYYY
        r"\b\d{4}[/-]\d{1,2}[/-]\d{1,2}\b",              # YYYY-MM-DD
        r"\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+\d{1,2},?\s+\d{4}\b",  # Jan 1, 2024
        r"\b\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+\d{4}\b",    # 1 Jan 2024
    ]
    for pattern in date_patterns:
        for match in re.finditer(pattern, text, re.IGNORECASE):
            entities.append({"type": "date", "value": match.group(), "start": match.start(), "end": match.end()})

    # Phone numbers
    phone_patterns = [
        r"\b\+?\d{1,3}[-.\s]?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}\b",
        r"\b\d{3}[-.\s]\d{3}[-.\s]\d{4}\b",
        r"\b\(\d{3}\)\s?\d{3}[-.\s]\d{4}\b",
    ]
    for pattern in phone_patterns:
        for match in re.finditer(pattern, text):
            entities.append({"type": "phone", "value": match.group(), "start": match.start(), "end": match.end()})

    # Currency amounts
    currency_patterns = [
        r"\$\s?\d+(?:,\d{3})*(?:\.\d{2})?",
        r"(?:USD|EUR|GBP|INR|Rs\.?)\s?\d+(?:,\d{3})*(?:\.\d{2})?",
        r"\d+(?:,\d{3})*(?:\.\d{2})?\s?(?:USD|EUR|GBP|INR|dollars|rupees)",
    ]
    for pattern in currency_patterns:
        for match in re.finditer(pattern, text, re.IGNORECASE):
            entities.append({"type": "currency", "value": match.group(), "start": match.start(), "end": match.end()})

    # URLs
    for match in re.finditer(r"https?://[^\s<>\"]+|www\.[^\s<>\"]+", text):
        entities.append({"type": "url", "value": match.group(), "start": match.start(), "end": match.end()})

    # Remove duplicates
    seen = set()
    unique_entities = []
    for entity in entities:
        key = (entity["type"], entity["value"])
        if key not in seen:
            seen.add(key)
            unique_entities.append(entity)

    return unique_entities


# --- Invoice Field Detection ---

def detect_invoice_fields(text: str) -> dict:
    """
    Detect common invoice fields: invoice number, date, total, tax, etc.
    """
    fields = {}

    # Invoice number
    inv_match = re.search(r"(?:Invoice|Inv|Bill)\s*(?:#|No\.?|Number)?\s*:?\s*([A-Za-z0-9-]+)", text, re.IGNORECASE)
    if inv_match:
        fields["invoice_number"] = inv_match.group(1)

    # Total amount
    total_match = re.search(r"(?:Total|Grand\s*Total|Amount\s*Due|Balance\s*Due)\s*:?\s*\$?\s*([\d,]+\.?\d*)", text, re.IGNORECASE)
    if total_match:
        fields["total"] = total_match.group(1)

    # Tax
    tax_match = re.search(r"(?:Tax|GST|VAT|Sales\s*Tax)\s*:?\s*\$?\s*([\d,]+\.?\d*)", text, re.IGNORECASE)
    if tax_match:
        fields["tax"] = tax_match.group(1)

    # Subtotal
    sub_match = re.search(r"(?:Subtotal|Sub\s*Total)\s*:?\s*\$?\s*([\d,]+\.?\d*)", text, re.IGNORECASE)
    if sub_match:
        fields["subtotal"] = sub_match.group(1)

    return fields


def process_ai_features(text: str) -> dict:
    """Run all AI features on the text and return combined results."""
    return {
        "corrected_text": auto_correct(text),
        "summary": summarize_text(text),
        "keywords": extract_keywords(text),
        "entities": detect_entities(text),
        "invoice_fields": detect_invoice_fields(text),
    }
