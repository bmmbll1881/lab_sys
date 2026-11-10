from fastapi import FastAPI, HTTPException
from fastapi.exceptions import RequestValidationError

from backend.database import Base, engine
from backend.api import api
from backend.common.exceptions import(
    BusinessException,
    business_exception_handler,
    http_exception_handler,
    validation_exception_handler,
    global_exception_handler
)

Base.metadata.create_all(bind=engine)

app = FastAPI()
app.include_router(api)

app.add_exception_handler(BusinessException, business_exception_handler)
app.add_exception_handler(HTTPException, http_exception_handler)
app.add_exception_handler(RequestValidationError, validation_exception_handler)
app.add_exception_handler(Exception, global_exception_handler)


@app.get("/")
def root():
    return {"message": "lab sys is running!"}


