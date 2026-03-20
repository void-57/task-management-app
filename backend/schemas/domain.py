from pydantic import BaseModel, Field, EmailStr
from typing import Optional, Any

class ResponseModel(BaseModel):
    success: bool
    message: str
    data: Optional[Any] = None

class UserRegister(BaseModel):
    email: EmailStr
    username: str
    password: str
    role: Optional[str] = "user"

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class TaskCreate(BaseModel):
    title: str
    description: Optional[str] = None
    status: Optional[str] = "pending"

class TaskUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    status: Optional[str] = None
