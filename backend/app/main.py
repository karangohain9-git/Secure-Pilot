from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.core.database import engine, Base
from app.api import (
    auth,
    businesses,
    scanner,
    assessment,
    assistant,
    malware,
    incidents,
    monitoring,
    reports,
    nist,
    dashboard,
)

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Ensure database schema is created on startup
    Base.metadata.create_all(bind=engine)
    yield

app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.PROJECT_VERSION,
    description="Secure Pilot - AI-assisted cybersecurity management platform designed for small and medium businesses.",
    lifespan=lifespan,
)

# CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register API v1 Routers
prefix = settings.API_V1_STR
app.include_router(auth.router, prefix=prefix)
app.include_router(businesses.router, prefix=prefix)
app.include_router(scanner.router, prefix=prefix)
app.include_router(assessment.router, prefix=prefix)
app.include_router(assistant.router, prefix=prefix)
app.include_router(malware.router, prefix=prefix)
app.include_router(incidents.router, prefix=prefix)
app.include_router(monitoring.router, prefix=prefix)
app.include_router(reports.router, prefix=prefix)
app.include_router(nist.router, prefix=prefix)
app.include_router(dashboard.router, prefix=prefix)

@app.get("/")
def root():
    return {
        "name": settings.PROJECT_NAME,
        "version": settings.PROJECT_VERSION,
        "tagline": "Navigate Cyber Threats. Secure Your Business.",
        "status": "operational",
        "docs_url": "/docs",
    }

@app.get("/health")
def health_check():
    return {"status": "healthy", "service": "secure-pilot-backend"}
