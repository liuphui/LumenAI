from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .api.endpoints.router import router
from .firestore_db import initialize_firestore

# Initialize Firestore
initialize_firestore()

app = FastAPI(
    title="AI Entry Management API",
    version="1.0.0",
    description="API for managing AI entries and processing jobs"
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Add request logging middleware
@app.middleware("http")
async def log_requests(request, call_next):
    print(f"\n>>> {request.method} {request.url.path}")
    if request.query_params:
        print(f"Query Params: {dict(request.query_params)}")
    try:
        body = await request.body()
        if body:
            print(f"Request Body: {body.decode()}")
    except:
        pass
    response = await call_next(request)
    print(f"<<< Response Status: {response.status_code}")
    return response

# Include routers
app.include_router(router)

@app.get("/health")
async def health_check():
    return {"status": "healthy"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
