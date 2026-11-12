from pydantic import BaseModel, ConfigDict


class UserResponse(BaseModel):
    id: int
    username: str
    name: str | None = None
    role: str
    email: str | None = None
    phone: str | None = None
    avatar: str | None = None
    status: int
    # 开启“从对象属性读取数据”
    model_config = ConfigDict(from_attributes=True)

class UserCreateRequest(BaseModel):
    username: str
    password: str = "123"
    name: str | None = None
    email: str | None = None
    phone: str | None = None
    avatar: str | None = None
    role: str | None = None
    status: int = 1

class UserUpdateRequest(BaseModel):
    name: str | None = None
    email: str | None = None
    phone: str | None = None
    avatar: str | None = None
    role: str | None = None
    status: int | None = None

class PasswordUpdateRequest(BaseModel):
    old_password: str
    new_password: str
