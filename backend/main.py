from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routes import auth_routes, tasks_routes
import logging

app = FastAPI(
    title="Task Management API",
    description="API with JWT Authentication, Role System, and CRUD for Tasks",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(name)s - %(levelname)s - %(message)s")
logger = logging.getLogger(__name__)
logger.info("FastAPI Application Tracking Initialized")

app.include_router(auth_routes.router, prefix="/api/v1/auth", tags=["Auth"])
app.include_router(tasks_routes.router, prefix="/api/v1/tasks", tags=["Tasks"])

@app.get("/")
def home():
    return {
        "success": True, 
        "message": "API running. Visit /docs for Swagger UI.", 
        "data": {}
    }
