from pydantic import BaseModel, EmailStr
from typing import Optional
from datetime import datetime


# Auth schemas
class UserCreate(BaseModel):
    username: str
    email: str
    password: str


class UserLogin(BaseModel):
    username: str
    password: str


class UserResponse(BaseModel):
    id: int
    username: str
    email: str
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class Token(BaseModel):
    access_token: str
    token_type: str


# Project schemas
class ProjectCreate(BaseModel):
    title: str = "Новый проект"
    client_name: str = ""
    client_contact: str = ""
    notes: str = ""


class ProjectUpdate(BaseModel):
    title: Optional[str] = None
    client_name: Optional[str] = None
    client_contact: Optional[str] = None
    notes: Optional[str] = None

    # Manufacturing parameters
    technology: Optional[str] = None
    material_name: Optional[str] = None
    material_density: Optional[float] = None
    material_price: Optional[float] = None
    material_waste: Optional[float] = None

    infill_percent: Optional[float] = None
    support_percent: Optional[float] = None
    print_time_hours: Optional[float] = None
    post_processing_hours: Optional[float] = None
    modeling_hours: Optional[float] = None

    quantity: Optional[int] = None
    is_batch: Optional[int] = None
    markup_coefficient: Optional[float] = None
    defect_rate: Optional[float] = None
    tax_rate: Optional[float] = None
    depreciation_rate: Optional[float] = None
    electricity_cost: Optional[float] = None
    electricity_consumption: Optional[float] = None
    hourly_rate: Optional[float] = None
    currency: Optional[str] = None
    language: Optional[str] = None


class ModelAnalysis(BaseModel):
    dimension_x: Optional[float] = None
    dimension_y: Optional[float] = None
    dimension_z: Optional[float] = None
    volume: Optional[float] = None
    polygon_count: Optional[int] = None


class CalculationResult(BaseModel):
    weight: Optional[float] = None
    material_cost: Optional[float] = None
    print_time_total: Optional[float] = None
    electricity_cost: Optional[float] = None
    depreciation_cost: Optional[float] = None
    labor_cost: Optional[float] = None
    defect_cost: Optional[float] = None
    base_cost: Optional[float] = None
    profit: Optional[float] = None
    tax: Optional[float] = None
    price_per_unit: Optional[float] = None
    price_total: Optional[float] = None


class ProjectResponse(BaseModel):
    model_config = {"protected_namespaces": (), "from_attributes": True}

    id: int
    user_id: int
    title: str
    client_name: str
    client_contact: str
    notes: str
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    # Model
    model_filename: Optional[str] = None
    model_status: Optional[str] = None
    model_error: Optional[str] = None

    # Dimensions
    dimension_x: Optional[float] = None
    dimension_y: Optional[float] = None
    dimension_z: Optional[float] = None
    volume: Optional[float] = None
    polygon_count: Optional[int] = None

    # Manufacturing parameters
    technology: str
    material_name: str
    material_density: float
    material_price: float
    material_waste: float

    infill_percent: float
    support_percent: float
    print_time_hours: float
    post_processing_hours: float
    modeling_hours: float

    quantity: int
    is_batch: int
    markup_coefficient: float
    defect_rate: float
    tax_rate: float
    depreciation_rate: float
    electricity_cost: float
    electricity_consumption: float
    hourly_rate: float
    currency: str
    language: str

    # Calculations
    calc_weight: Optional[float] = None
    calc_material_cost: Optional[float] = None
    calc_print_time_total: Optional[float] = None
    calc_electricity_cost: Optional[float] = None
    calc_depreciation_cost: Optional[float] = None
    calc_labor_cost: Optional[float] = None
    calc_defect_cost: Optional[float] = None
    calc_base_cost: Optional[float] = None
    calc_profit: Optional[float] = None
    calc_tax: Optional[float] = None
    calc_price_per_unit: Optional[float] = None
    calc_price_total: Optional[float] = None

    # AI
    ai_description: Optional[str] = None
    ai_commercial_text: Optional[str] = None



class AIGenerateRequest(BaseModel):
    pass


class AIGenerateResponse(BaseModel):
    description: str
    commercial_text: str
