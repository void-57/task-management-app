# FastAPI & React Task Management Platform

This is a full-stack task management application developed as a backend engineering assignment. The project demonstrates secure REST API design, role-based access control, and scalable deployment configurations.

## Stack Overview
- Backend: FastAPI (Python), PyMongo, bcrypt, python-jose
- Frontend: React.js, Vite
- Database & Cache: MongoDB Atlas, Redis
- Deployment: Docker, Docker Compose

## Core Features
- Authentication: Secure password hashing (bcrypt) and JWT middleware.
- Role-Based Access Control (RBAC): Standard user vs elevated admin roles. The admin role can access protected endpoints (e.g., fetching all systemic tasks).
- RESTful CRUD: Full capabilities for task management.
- API Versioning & Standardized Responses: All routes strictly follow the `/api/v1/` prefix and return a standard JSON formatting signature (success, message, data).
- Validation & Error Handling: Strict type checking and request validation using Pydantic models.
- Modular Architecture: The codebase is separated into specific domains (schemas, routes, database, auth) to keep the repository clean and scalable. 
- Redis Caching: Read-heavy endpoints use Redis caching to minimize MongoDB latency, including cache-invalidation hooks on data mutation.
- Logging: Built-in Python logging to track system-wide events and cache metrics.

## Project Structure
```text
backend/
 ├── main.py                
 ├── database/              
 ├── auth/                 
 ├── schemas/               
 └── routes/                
```

## Running the Application

### 1. Docker Deployment (Recommended)
You can run the entire stack (MongoDB, Redis, Backend, Frontend) with a single command:
```bash
docker-compose up -d --build
```
- The frontend will be available at: http://localhost:5173
- The backend API will be running at: http://localhost:8000

---

### 2. Manual Local Deployment
If you prefer running everything natively without Docker:

**Backend Setup:**
```bash
cd backend
python -m venv venv

# Activate Environment (Windows)
.\venv\Scripts\activate

# Activate Environment (Mac/Linux)
source venv/bin/activate

pip install -r requirements.txt
uvicorn main:app --reload --port 8080
```

**Frontend Setup:**
Open a new terminal window:
```bash
cd frontend
npm install
npm run dev
```

## API Documentation
Once the backend is live, FastAPI provides auto-generated interactive API documentation mapping out all endpoints.
Go to: http://127.0.0.1:8080/docs

## Demo User Accounts
To test the Role-Based Access endpoints out of the box, you must dynamically "seed" the Admin account on your very first launch.

Whether you are running the project natively (Local Testing) or using Docker Compose, your MongoDB database will securely start completely empty. To configure the primary Administrator:
1. Go to your Swagger API Docs (`http://localhost:8000/docs` for Docker, or `http://127.0.0.1:8080/docs` for Local Testing).
2. Click to expand **`POST /api/v1/auth/register`** and click **Try it out**.
3. Paste the following JSON Payload and click **Execute**:
```json
{
  "email": "admin@primetrade.ai",
  "username": "Admin",
  "password": "admin123",
  "role": "admin"
}
```
Once injected, you can log into the React App (`http://localhost:5173/`) using `admin@primetrade.ai` / `admin123` to freely test the Administrator Dashboard!
