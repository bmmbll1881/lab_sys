from pydantic import BaseModel, ConfigDict


class LabResponse(BaseModel):
    id: int
    name: str
    description: str | None = None
    img: str | None = None
    address: str | None = None
    capacity: int
    lab_status: int
    open_time: str | None = None
    close_time: str | None = None
    # 开启“从对象属性读取数据”
    model_config = ConfigDict(from_attributes=True)

class LabCreateRequest(BaseModel):
    name: str
    description: str | None = None
    img: str | None = None
    address: str | None = None
    capacity: int = 0
    lab_status: int = 1
    open_time: str | None = None
    close_time: str | None = None

class LabUpdateRequest(BaseModel):
    name: str | None = None
    description: str | None = None
    img: str | None = None
    address: str | None = None
    capacity: int | None = None
    lab_status: int | None = None
    open_time: str | None = None
    close_time: str | None = None
