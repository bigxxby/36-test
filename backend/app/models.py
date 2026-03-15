from sqlalchemy import Column, Integer, String, Float, Text, DateTime, ForeignKey, Enum as SAEnum
from sqlalchemy.orm import relationship
from datetime import datetime, timezone
import enum

from .database import Base


class TaskStatus(str, enum.Enum):
    PENDING = "pending"
    PROCESSING = "processing"
    COMPLETED = "completed"
    ERROR = "error"


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(100), unique=True, index=True, nullable=False)
    email = Column(String(255), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    projects = relationship("Project", back_populates="owner", cascade="all, delete-orphan")


class Project(Base):
    __tablename__ = "projects"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    title = Column(String(255), nullable=False, default="Новый проект")
    client_name = Column(String(255), default="")
    client_contact = Column(String(255), default="")
    notes = Column(Text, default="")
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    # Model analysis results
    model_filename = Column(String(255), nullable=True)
    model_filepath = Column(String(500), nullable=True)
    model_status = Column(String(20), nullable=True, default=None)
    model_error = Column(Text, nullable=True)

    # Dimensions
    dimension_x = Column(Float, nullable=True)
    dimension_y = Column(Float, nullable=True)
    dimension_z = Column(Float, nullable=True)
    volume = Column(Float, nullable=True)  # cm³
    polygon_count = Column(Integer, nullable=True)

    # Manufacturing parameters
    technology = Column(String(50), default="FDM")
    material_name = Column(String(100), default="PLA")
    material_density = Column(Float, default=1.24)  # g/cm³
    material_price = Column(Float, default=25.0)  # per kg
    material_waste = Column(Float, default=1.1)  # waste coefficient (10% waste)

    infill_percent = Column(Float, default=20.0)
    support_percent = Column(Float, default=10.0)
    print_time_hours = Column(Float, default=0.0)
    post_processing_hours = Column(Float, default=0.0)
    modeling_hours = Column(Float, default=0.0)

    # Economics
    quantity = Column(Integer, default=1)
    is_batch = Column(Integer, default=0)  # 0 = single, 1 = batch
    markup_coefficient = Column(Float, default=2.0)
    defect_rate = Column(Float, default=5.0)  # %
    tax_rate = Column(Float, default=20.0)  # %
    depreciation_rate = Column(Float, default=50.0)  # per hour
    electricity_cost = Column(Float, default=5.0)  # per kWh
    electricity_consumption = Column(Float, default=0.3)  # kWh per print hour
    hourly_rate = Column(Float, default=500.0)  # labor cost per hour
    currency = Column(String(10), default="RUB")
    language = Column(String(10), default="ru")

    # Calculation results (stored as JSON-like fields)
    calc_weight = Column(Float, nullable=True)
    calc_material_cost = Column(Float, nullable=True)
    calc_print_time_total = Column(Float, nullable=True)
    calc_electricity_cost = Column(Float, nullable=True)
    calc_depreciation_cost = Column(Float, nullable=True)
    calc_labor_cost = Column(Float, nullable=True)
    calc_defect_cost = Column(Float, nullable=True)
    calc_base_cost = Column(Float, nullable=True)
    calc_profit = Column(Float, nullable=True)
    calc_tax = Column(Float, nullable=True)
    calc_price_per_unit = Column(Float, nullable=True)
    calc_price_total = Column(Float, nullable=True)

    # AI description
    ai_description = Column(Text, nullable=True)
    ai_commercial_text = Column(Text, nullable=True)

    owner = relationship("User", back_populates="projects")


class ProcessingTask(Base):
    __tablename__ = "processing_tasks"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=False)
    status = Column(String(20), default=TaskStatus.PENDING.value)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    started_at = Column(DateTime, nullable=True)
    completed_at = Column(DateTime, nullable=True)
    error_message = Column(Text, nullable=True)

    project = relationship("Project")
