import os
import redis
import json
import logging
from fastapi import APIRouter, Depends, HTTPException, status
from typing import List
from schemas.domain import TaskCreate, TaskUpdate, ResponseModel
from database.connection import tasks_collection, users_collection
from auth.jwt_handler import get_current_active_user, require_admin
from bson.objectid import ObjectId

logger = logging.getLogger(__name__)

# Add strict 1-second timeout to prevent the API from hanging if you test without turning on the Docker Redis container!
redis_client = redis.Redis.from_url(
    os.getenv("REDIS_URL", "redis://localhost:6379"), 
    decode_responses=True, 
    socket_connect_timeout=0.1, 
    socket_timeout=0.1
)

router = APIRouter()

def invalidate_cache(user_id: str):
    try:
        redis_client.delete(f"tasks_user_{user_id}")
    except Exception as e:
        logger.warning(f"Redis cache delete failed for user {user_id}: {e}")

@router.post("/", response_model=ResponseModel)
async def create_task(task: TaskCreate, current_user: dict = Depends(get_current_active_user)):
    task_dict = task.model_dump()
    user_id = str(current_user["_id"])
    task_dict["user_id"] = user_id
    
    res = tasks_collection.insert_one(task_dict)
    task_dict["_id"] = str(res.inserted_id)
    
    invalidate_cache(user_id)
    logger.info(f"Task created for user {user_id}")
    
    return ResponseModel(success=True, message="Task created", data=task_dict)

@router.get("/", response_model=ResponseModel)
async def get_tasks(current_user: dict = Depends(get_current_active_user)):
    user_id = str(current_user["_id"])
    cache_key = f"tasks_user_{user_id}"
    
    try:
        cached = redis_client.get(cache_key)
        if cached:
            logger.info(f"Cache HIT for user tasks: {user_id}")
            return ResponseModel(success=True, message="Tasks retrieved (Cached)", data=json.loads(cached))
    except Exception as e:
        logger.warning(f"Redis cache GET failed: {e}")

    logger.info(f"Cache MISS for user tasks: {user_id}. Fetching from DB.")
    tasks = list(tasks_collection.find({"user_id": user_id}))
    for t in tasks:
        t["_id"] = str(t["_id"])
        
    try:
        redis_client.setex(cache_key, 60, json.dumps(tasks))
    except Exception as e:
        logger.warning(f"Redis cache SET failed: {e}")
        
    return ResponseModel(success=True, message="Tasks retrieved", data=tasks)

@router.put("/{task_id}", response_model=ResponseModel)
async def update_task(task_id: str, task_update: TaskUpdate, current_user: dict = Depends(get_current_active_user)):
    user_id = str(current_user["_id"])
    update_data = {k: v for k, v in task_update.model_dump(exclude_unset=True).items()}
    
    if not update_data:
        raise HTTPException(status_code=400, detail="No fields to update")
        
    try:
        obj_id = ObjectId(task_id)
    except:
        raise HTTPException(status_code=400, detail="Invalid task ID")

    res = tasks_collection.update_one(
        {"_id": obj_id, "user_id": user_id},
        {"$set": update_data}
    )
    
    if res.matched_count == 0:
        raise HTTPException(status_code=404, detail="Task not found or unauthorized")
        
    updated_task = tasks_collection.find_one({"_id": obj_id})
    updated_task["_id"] = str(updated_task["_id"])
    
    invalidate_cache(user_id)
    logger.info(f"Task {task_id} updated for user {user_id}")
    
    return ResponseModel(success=True, message="Task updated", data=updated_task)

@router.delete("/{task_id}", response_model=ResponseModel)
async def delete_task(task_id: str, current_user: dict = Depends(get_current_active_user)):
    user_id = str(current_user["_id"])
    try:
        obj_id = ObjectId(task_id)
    except:
        raise HTTPException(status_code=400, detail="Invalid task ID")

    res = tasks_collection.delete_one({"_id": obj_id, "user_id": user_id})
    
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Task not found or unauthorized")
        
    invalidate_cache(user_id)
    logger.info(f"Task {task_id} deleted for user {user_id}")
    
    return ResponseModel(success=True, message="Task deleted", data=None)

@router.get("/all", response_model=ResponseModel)
async def get_all_tasks_admin(current_user: dict = Depends(require_admin)):
    tasks = list(tasks_collection.find({}))
    users = {str(u["_id"]): u for u in users_collection.find({})}
    
    for t in tasks:
        t["_id"] = str(t["_id"])
        u_id = t.get("user_id")
        t["username"] = users.get(u_id, {}).get("username", "Unknown User")
        t["user_email"] = users.get(u_id, {}).get("email", "Unknown Email")
        
    logger.info(f"Admin {current_user['_id']} fetched all systemic tasks.")
    return ResponseModel(success=True, message="All tasks retrieved (Admin)", data=tasks)
