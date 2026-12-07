from __future__ import annotations

from sqlalchemy import Integer, Text
from sqlalchemy.orm import Mapped, mapped_column

from .base import Base


class SysUser(Base):
    __tablename__ = "sys_user"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    nickname: Mapped[str] = mapped_column(Text, nullable=False)
    real_name: Mapped[str | None] = mapped_column(Text)
    mobile: Mapped[str | None] = mapped_column(Text)
    email: Mapped[str | None] = mapped_column(Text)
    gender: Mapped[str | None] = mapped_column(Text)
    avatar_url: Mapped[str | None] = mapped_column(Text)
    birthday: Mapped[str | None] = mapped_column(Text)
    yn: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    last_login_at: Mapped[str | None] = mapped_column(Text)
    created_at: Mapped[str] = mapped_column(Text, nullable=False)
    updated_at: Mapped[str] = mapped_column(Text, nullable=False)


class StaffProfile(Base):
    __tablename__ = "staff_profile"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(Integer, nullable=False)
    institution_id: Mapped[int] = mapped_column(Integer, nullable=False)
    campus_id: Mapped[int | None] = mapped_column(Integer)
    dept_id: Mapped[int | None] = mapped_column(Integer)
    staff_no: Mapped[str] = mapped_column(Text, nullable=False)
    staff_role_id: Mapped[int] = mapped_column(Integer, nullable=False)
    teacher_intro: Mapped[str | None] = mapped_column(Text)
    yn: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    created_at: Mapped[str] = mapped_column(Text, nullable=False)
    updated_at: Mapped[str] = mapped_column(Text, nullable=False)


class StudentProfile(Base):
    __tablename__ = "student_profile"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(Integer, nullable=False)
    learner_identity_id: Mapped[int] = mapped_column(Integer, nullable=False)
    learning_goal_id: Mapped[int] = mapped_column(Integer, nullable=False)
    education_level_id: Mapped[int | None] = mapped_column(Integer)
    grade_id: Mapped[int | None] = mapped_column(Integer)
    school_name: Mapped[str | None] = mapped_column(Text)
    entrance_year: Mapped[int | None] = mapped_column(Integer)
    industry_name: Mapped[str | None] = mapped_column(Text)
    job_role_name: Mapped[str | None] = mapped_column(Text)
    career_stage: Mapped[str | None] = mapped_column(Text)
    years_of_experience: Mapped[int | None] = mapped_column(Integer)
    profile_note: Mapped[str | None] = mapped_column(Text)
    yn: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    created_at: Mapped[str] = mapped_column(Text, nullable=False)
    updated_at: Mapped[str] = mapped_column(Text, nullable=False)


class SysUserRole(Base):
    __tablename__ = "sys_user_role"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(Integer, nullable=False)
    role_type: Mapped[str] = mapped_column(Text, nullable=False)
    role_id: Mapped[int] = mapped_column(Integer, nullable=False)
    institution_id: Mapped[int | None] = mapped_column(Integer)
    scope_node_type: Mapped[str] = mapped_column(Text, nullable=False)
    scope_node_id: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    yn: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    granted_by: Mapped[int | None] = mapped_column(Integer)
    granted_at: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[str] = mapped_column(Text, nullable=False)
    updated_at: Mapped[str] = mapped_column(Text, nullable=False)
