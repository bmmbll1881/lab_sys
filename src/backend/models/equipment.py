from sqlalchemy.orm import Mapped, mapped_column, relationship

from sqlalchemy import String, Integer, ForeignKey

from backend.database import Base
from backend.models.lab import Lab


class Equipment(Base):
    __tablename__ = "equipments"
    __table_args__ = {"comment": "设备表"}

    lab_id: Mapped[int] = mapped_column(ForeignKey("labs.id"), comment="所属实验室", nullable=False)
    name: Mapped[str] = mapped_column(String(50), comment="名称", nullable=False)
    description: Mapped[str] = mapped_column(String(500), comment="描述", nullable=True)
    img: Mapped[str] = mapped_column(String(255), comment="图片", nullable=True)
    spec: Mapped[str] = mapped_column(String(100), comment="规格", nullable=True)
    count: Mapped[int] = mapped_column(Integer, comment="数量", default=1)
    status: Mapped[int] = mapped_column(Integer, comment="状态,1:正常 0:禁用", default=1)

    lab: Mapped[Lab] = relationship()
