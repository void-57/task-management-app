from fastapi import APIRouter, HTTPException, status, Depends
from fastapi.security import OAuth2PasswordRequestForm
from schemas.domain import UserRegister, ResponseModel
from auth.jwt_handler import get_password_hash, verify_password, create_access_token, ACCESS_TOKEN_EXPIRE_MINUTES
from database.connection import users_collection
from datetime import timedelta

router = APIRouter()

@router.post("/register", response_model=ResponseModel)
async def register(user: UserRegister):
    existing_user = users_collection.find_one({"email": user.email})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
        
    user_dict = user.model_dump()
    user_dict["password"] = get_password_hash(user_dict["password"])
    
    res = users_collection.insert_one(user_dict)
    user_dict["_id"] = str(res.inserted_id)
    del user_dict["password"]
    
    return ResponseModel(success=True, message="User registered successfully", data=user_dict)

@router.post("/login")
async def login(form_data: OAuth2PasswordRequestForm = Depends()):
    user = users_collection.find_one({"email": form_data.username})
    if not user or not verify_password(form_data.password, user["password"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
        
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": str(user["_id"]), "role": user.get("role", "user")}, expires_delta=access_token_expires
    )
    
    user_data = {
        "id": str(user["_id"]),
        "email": user["email"],
        "username": user["username"],
        "role": user.get("role", "user")
    }
    
    return {
        "access_token": access_token, 
        "token_type": "bearer",
        "success": True,
        "message": "Login successful",
        "data": {
            "token": access_token,
            "user": user_data
        }
    }
