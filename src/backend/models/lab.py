from sqlalchemy.orm import Mapped, mapped_column

from sqlalchemy import String, Integer

from backend.database import Base


class Lab(Base):
    __tablename__ = "labs"
    __table_args__ = {"comment": "实验室表"}

    name: Mapped[str] = mapped_column(String(50), unique=True, comment="名称")
    description: Mapped[str] = mapped_column(String(500), comment="描述", nullable=True)
    img: Mapped[str] = mapped_column(String(255), comment="图片", nullable=True)
    address: Mapped[str] = mapped_column(String(100), comment="地址", nullable=True)
    capacity: Mapped[int] = mapped_column(Integer, comment="容量", default=0)
    lab_status: Mapped[int] = mapped_column(Integer, comment="状态,1:正常 0:禁用", default=1)
    open_time: Mapped[str] = mapped_column(String(20), comment="开放时间", nullable=True)
    close_time: Mapped[str] = mapped_column(String(20), comment="关闭时间", nullable=True)
