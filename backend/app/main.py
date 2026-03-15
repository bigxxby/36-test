import logging
import os
from contextlib import asynccontextmanager
from dotenv import load_dotenv

# Load .env file from backend directory
load_dotenv(os.path.join(os.path.dirname(os.path.dirname(__file__)), ".env"))

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from .database import engine, Base
from .routes import auth, projects
from .worker import start_worker, stop_worker

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    logger.info("Starting application...")

    # Create tables
    Base.metadata.create_all(bind=engine)
    logger.info("Database tables created")

    # Ensure directories
    os.makedirs("data/uploads", exist_ok=True)

    # Start background worker
    start_worker()
    logger.info("Background worker started")

    yield

    # Shutdown
    stop_worker()
    logger.info("Application shutdown complete")


app = FastAPI(
    title="3D Cost Calculator",
    description="Онлайн-калькулятор стоимости 3D-изделий",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(auth.router)
app.include_router(projects.router)


@app.get("/api/health")
def health_check():
    return {"status": "ok", "message": "3D Cost Calculator API is running"}
