from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict
from pydantic import Field

class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    PROJECT_NAME: str = "Secure Pilot"
    PROJECT_VERSION: str = "1.0.0"
    API_V1_STR: str = "/api/v1"
    
    SECRET_KEY: str = "secure-pilot-super-secret-key-change-in-production-2026-xyz"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7 days

    DATABASE_URL: str = "sqlite:///./secure_pilot.db"
    
    # AI Assistant Configuration
    GEMINI_API_KEY: str = ""
    GEMINI_MODEL: str = "gemini-1.5-flash"
    
    # External Security Integrations (Configurable)
    SAFE_BROWSING_API_KEY: str = ""
    VIRUSTOTAL_API_KEY: str = ""

    # Razorpay Payment Gateway (Test Mode / Configurable)
    RAZORPAY_KEY_ID: str = "rzp_test_SecurePilot2026"
    RAZORPAY_KEY_SECRET: str = "secure_pilot_rzp_secret_key_demo"
    
    # Scanner Limits & SSRF Protections
    SCANNER_TIMEOUT_SECONDS: int = 10
    SCANNER_MAX_REDIRECTS: int = 5
    SCANNER_MAX_RESPONSE_BYTES: int = 5 * 1024 * 1024  # 5MB
    SCANNER_ALLOWED_PORTS: List[int] = Field(default_factory=lambda: [80, 443])
    SCANNER_RATE_LIMIT_PER_MINUTE: int = 10
    
    # CORS
    CORS_ORIGINS: List[str] = Field(default_factory=lambda: [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://localhost:4173",
        "*"
    ])

settings = Settings()
