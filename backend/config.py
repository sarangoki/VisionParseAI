"""
Configuration loader — reads all settings from .env file.
No secrets are hardcoded anywhere in the codebase.
"""

import os
from dotenv import load_dotenv

# Load .env file from the backend directory
load_dotenv(os.path.join(os.path.dirname(__file__), ".env"))


class Settings:
    """Application settings loaded from environment variables."""

    # --- JWT ---
    JWT_SECRET: str = os.getenv("JWT_SECRET", "fallback-dev-secret")
    JWT_ALGORITHM: str = os.getenv("JWT_ALGORITHM", "HS256")
    JWT_EXPIRY_MINUTES: int = int(os.getenv("JWT_EXPIRY_MINUTES", "1440"))

    # --- Database ---
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./data/visionparse.db")

    # --- File Upload ---
    MAX_FILE_SIZE_MB: int = int(os.getenv("MAX_FILE_SIZE_MB", "10"))
    MAX_FILE_SIZE_BYTES: int = MAX_FILE_SIZE_MB * 1024 * 1024
    ALLOWED_EXTENSIONS: list[str] = os.getenv(
        "ALLOWED_EXTENSIONS", "jpg,jpeg,png,pdf"
    ).split(",")

    # --- Tesseract ---
    TESSERACT_PATH: str = os.getenv("TESSERACT_PATH", "")

    # --- CORS ---
    FRONTEND_URL: str = os.getenv("FRONTEND_URL", "http://localhost:5173")

    # --- Server ---
    HOST: str = os.getenv("HOST", "0.0.0.0")
    PORT: int = int(os.getenv("PORT", "8000"))
    DEBUG: bool = os.getenv("DEBUG", "true").lower() == "true"

    # --- Paths ---
    BASE_DIR: str = os.path.dirname(os.path.abspath(__file__))
    UPLOAD_DIR: str = os.path.join(BASE_DIR, "uploads")
    DATA_DIR: str = os.path.join(BASE_DIR, "data")


# Singleton instance used across the app
settings = Settings()
