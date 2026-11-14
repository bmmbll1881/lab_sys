from fastapi import APIRouter
from backend.api.auth import router as auth_router
from backend.api.user import router as user_router
from backend.api.file import router as file_router
from backend.api.lab import router as lab_router
from backend.api.equipment import router as equipment_router
from backend.api.reservation import router as reservation_router
from backend.api.ai import router as ai_router

api = APIRouter(prefix='/api')

api.include_router(auth_router)
api.include_router(user_router)
api.include_router(file_router)
api.include_router(lab_router)
api.include_router(equipment_router)
api.include_router(reservation_router)
api.include_router(ai_router)







