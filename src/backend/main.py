import asyncio
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException
from fastapi.exceptions import RequestValidationError
from starlette.middleware.cors import CORSMiddleware
from starlette.staticfiles import StaticFiles
from backend.config import UPLOAD_DIR
from backend.models.user import User
from backend.models.lab import Lab
from backend.models.equipment import Equipment
from backend.models.reservation import Reservation

from backend.database import Base, engine
from backend.api import api
from backend.common.exceptions import(
    BusinessException,
    business_exception_handler,
    http_exception_handler,
    validation_exception_handler,
    global_exception_handler
)
from backend.services import reservation_service


Base.metadata.create_all(bind=engine)

@asynccontextmanager
async def life_span(_: FastAPI):
    expire_reservations_task = asyncio.create_task(reservation_service.run_expire_pending())
    yield
    expire_reservations_task.cancel()

app = FastAPI(lifespan=life_span)

origins = [
    "*"
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api)

app.add_exception_handler(BusinessException, business_exception_handler)
app.add_exception_handler(HTTPException, http_exception_handler)
app.add_exception_handler(RequestValidationError, validation_exception_handler)
app.add_exception_handler(Exception, global_exception_handler)

# 挂载静态文件目录 http://127.0.0.1:8000/uploads/xxx.jpg
app.mount("/uploads", StaticFiles(directory=UPLOAD_DIR), name="uploads")

@app.get("/")
def root():
    return {"message": "lab sys is running!"}


