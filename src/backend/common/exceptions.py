from fastapi import Request, HTTPException
from fastapi.responses import JSONResponse
from backend.common.response import Response
from fastapi.exceptions import RequestValidationError


class BusinessException(Exception):
    def __init__(self, message: str, code: int=500, status_code: int=500):
        self.code = code
        self.message = message
        self.status_code = status_code
        super().__init__(message)

async def business_exception_handler(request: Request, exc: BusinessException):
    return JSONResponse(
        status_code=exc.status_code,
        content=Response.error(code = exc.code, message = exc.message).model_dump()
    )

async def http_exception_handler(request: Request, exc: HTTPException):
    return JSONResponse(
        status_code=exc.status_code,
        headers=exc.headers,
        content=Response.error(code = exc.status_code, message = exc.detail).model_dump()
    )

async def validation_exception_handler(request: Request, exc: RequestValidationError):
    return JSONResponse(
        status_code=422,
        content=Response.error(code = 422, message = "参数错误").model_dump()
    )

async def global_exception_handler(request: Request, exc: Exception):
    return JSONResponse(
        status_code=500,
        content=Response.error(code = 500, message = "服务器错误").model_dump()
    )