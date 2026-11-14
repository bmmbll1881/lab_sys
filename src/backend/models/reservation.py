from sqlalchemy.orm import Mapped, mapped_column, relationship

from sqlalchemy import String, Integer, ForeignKey

from backend.database import Base
from backend.models.equipment import Equipment
from backend.models.lab import Lab
from backend.models.user import User


class Reservation(Base):
    __tablename__ = "reservations"
    __table_args__ = {"comment": "预约表"}

    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), comment="用户", nullable=False)
    lab_id: Mapped[int] = mapped_column(ForeignKey("labs.id"), comment="实验室", nullable=False)
    equipment_id: Mapped[int] = mapped_column(ForeignKey("equipments.id"), comment="设备", nullable=True)
    date: Mapped[str] = mapped_column(String(50), comment="预约日期", nullable=False)
    start_time: Mapped[str] = mapped_column(String(50), comment="预约开始时间", nullable=False)
    end_time: Mapped[str] = mapped_column(String(50), comment="预约结束时间", nullable=False)
    remark: Mapped[str] = mapped_column(String(255), comment="备注", nullable=True)
    status: Mapped[int] = mapped_column(Integer, comment="状态,0:待处理 1:已通过 2:已拒绝 3:已取消", default=0)

    user: Mapped[User] = relationship()
    lab: Mapped[Lab] = relationship()
    equipment: Mapped[Equipment] = relationship()
