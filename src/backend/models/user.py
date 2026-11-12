from sqlalchemy.orm import Mapped, mapped_column

from sqlalchemy import String

from backend.database import Base


class User(Base):
    __tablename__ = "users"
    __table_args__ = {"comment": "用户表"}

    username: Mapped[str] = mapped_column(String(20), unique=True, comment="用户名")
    password: Mapped[str] = mapped_column(String(255), comment="密码")
    name: Mapped[str] = mapped_column(String(20), comment="姓名")
    role: Mapped[str] = mapped_column(String(20), comment="角色")
    email: Mapped[str | None] = mapped_column(String(20), comment="用户邮箱")
    phone: Mapped[str | None] = mapped_column(String(20), comment="用户手机")
    avatar: Mapped[str | None] = mapped_column(String(255), comment="用户头像")
    status: Mapped[int] = mapped_column(default=1, comment="状态,1:正常 0:禁用")
