"""
HEALTH-AI Backend — FastAPI app
Sprint 2: Domain context (TASK-1), CSV upload (TASK-4, TASK-5), Column validation (TASK-8), Prepare stats (TASK-15–17)
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from routes.domains import router as domains_router
from routes.upload import router as upload_router
from routes.prepare import router as prepare_router
from routes.model import router as model_router

app = FastAPI(
    title="HEALTH-AI ML Tool API",
    description="Backend for ML Visualization Tool — domains, upload, prepare",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(domains_router)
app.include_router(upload_router)
app.include_router(prepare_router)
app.include_router(model_router)


@app.get("/")
def root():
    return {"message": "HEALTH-AI API", "docs": "/docs"}
