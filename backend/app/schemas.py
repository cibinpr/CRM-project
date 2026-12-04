from datetime import datetime
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, EmailStr, Field

RoleType = Literal["admin", "sales_manager", "sales_rep", "viewer"]
ContactStatus = Literal["lead", "active", "inactive"]
DealStage = Literal["qualified", "proposal", "negotiation", "closed_won", "closed_lost"]
ActivityType = Literal["call", "email", "meeting", "task", "note"]


# --- Auth & Users ---
class UserCreate(BaseModel):
    email: EmailStr
    full_name: str = Field(min_length=2, max_length=150)
    password: str = Field(min_length=6, max_length=128)


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserUpdate(BaseModel):
    full_name: Optional[str] = Field(default=None, min_length=2, max_length=150)
    role: Optional[RoleType] = None
    is_active: Optional[bool] = None


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    email: str
    full_name: str
    role: str
    is_active: bool
    created_at: datetime


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


# --- Companies ---
class CompanyBase(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    industry: Optional[str] = None
    website: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    annual_revenue: float = Field(default=0.0, ge=0)


class CompanyCreate(CompanyBase):
    pass


class CompanyUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=200)
    industry: Optional[str] = None
    website: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    annual_revenue: Optional[float] = Field(default=None, ge=0)


class CompanyOut(CompanyBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    owner_id: int
    created_at: datetime


# --- Contacts ---
class ContactBase(BaseModel):
    first_name: str = Field(min_length=1, max_length=100)
    last_name: str = Field(min_length=1, max_length=100)
    email: EmailStr
    phone: Optional[str] = None
    job_title: Optional[str] = None
    status: ContactStatus = "lead"
    source: Optional[str] = "Website"
    company_id: Optional[int] = None


class ContactCreate(ContactBase):
    pass


class ContactUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    last_name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    email: Optional[EmailStr] = None
    phone: Optional[str] = None
    job_title: Optional[str] = None
    status: Optional[ContactStatus] = None
    source: Optional[str] = None
    company_id: Optional[int] = None


class ContactOut(ContactBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    owner_id: int
    company_name: Optional[str] = None
    created_at: datetime


class CsvImportSummary(BaseModel):
    created: int
    skipped: int
    errors: list[str]


# --- Deals ---
class DealBase(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    value: float = Field(default=0.0, ge=0)
    stage: DealStage = "qualified"
    probability: int = Field(default=25, ge=0, le=100)
    expected_close_date: Optional[str] = None
    company_id: Optional[int] = None
    contact_id: Optional[int] = None


class DealCreate(DealBase):
    pass


class DealUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=200)
    value: Optional[float] = Field(default=None, ge=0)
    stage: Optional[DealStage] = None
    probability: Optional[int] = Field(default=None, ge=0, le=100)
    expected_close_date: Optional[str] = None
    company_id: Optional[int] = None
    contact_id: Optional[int] = None


class DealOut(DealBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    owner_id: int
    owner_name: Optional[str] = None
    company_name: Optional[str] = None
    contact_name: Optional[str] = None
    created_at: datetime


# --- Activities ---
class ActivityBase(BaseModel):
    type: ActivityType = "task"
    subject: str = Field(min_length=1, max_length=200)
    description: Optional[str] = None
    due_date: Optional[str] = None
    completed: bool = False
    contact_id: Optional[int] = None
    deal_id: Optional[int] = None


class ActivityCreate(ActivityBase):
    pass


class ActivityUpdate(BaseModel):
    type: Optional[ActivityType] = None
    subject: Optional[str] = Field(default=None, min_length=1, max_length=200)
    description: Optional[str] = None
    due_date: Optional[str] = None
    completed: Optional[bool] = None
    contact_id: Optional[int] = None
    deal_id: Optional[int] = None


class ActivityOut(ActivityBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    owner_id: int
    owner_name: Optional[str] = None
    created_at: datetime
