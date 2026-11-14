from typing import List, Optional, Dict, Any
from datetime import datetime
from pydantic import BaseModel, EmailStr, Field

# User Schemas
class UserCreate(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8)
    full_name: Optional[str] = None

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserOut(BaseModel):
    id: int
    email: EmailStr
    full_name: Optional[str] = None
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut

# Business Schemas
class BusinessCreate(BaseModel):
    name: str
    industry: Optional[str] = None
    website_url: Optional[str] = None
    size: Optional[str] = None
    employees_count: Optional[int] = None
    hosting_provider: Optional[str] = None
    email_provider: Optional[str] = None
    uses_online_payments: bool = False
    stores_customer_data: bool = False
    mfa_enabled: bool = False
    regular_backups: bool = False
    antivirus_installed: bool = False
    onboarding_completed: bool = False

class BusinessUpdate(BaseModel):
    name: Optional[str] = None
    industry: Optional[str] = None
    website_url: Optional[str] = None
    size: Optional[str] = None
    employees_count: Optional[int] = None
    hosting_provider: Optional[str] = None
    email_provider: Optional[str] = None
    uses_online_payments: Optional[bool] = None
    stores_customer_data: Optional[bool] = None
    mfa_enabled: Optional[bool] = None
    regular_backups: Optional[bool] = None
    antivirus_installed: Optional[bool] = None
    onboarding_completed: Optional[bool] = None

class BusinessOut(BaseModel):
    id: int
    name: str
    industry: Optional[str] = None
    website_url: Optional[str] = None
    size: Optional[str] = None
    employees_count: Optional[int] = None
    hosting_provider: Optional[str] = None
    email_provider: Optional[str] = None
    uses_online_payments: bool
    stores_customer_data: bool
    mfa_enabled: bool
    regular_backups: bool
    antivirus_installed: bool
    onboarding_completed: bool
    created_at: datetime

    class Config:
        from_attributes = True

# Website Schemas
class WebsiteCreate(BaseModel):
    domain: str
    url: str

class WebsiteOut(BaseModel):
    id: int
    business_id: int
    domain: str
    url: str
    verified: bool
    last_scanned_at: Optional[datetime] = None
    created_at: datetime

    class Config:
        from_attributes = True

# Scan Findings & Scans
class ScanFindingOut(BaseModel):
    id: int
    check_id: str
    check_name: str
    category: str
    status: str
    severity: str
    description: str
    technical_evidence: Optional[str] = None
    business_impact: Optional[str] = None
    remediation: Optional[str] = None
    verification_status: str
    nist_function: str
    nist_category: str
    created_at: datetime

    class Config:
        from_attributes = True

class FindingUpdateStatus(BaseModel):
    verification_status: str  # RESOLVED_BY_USER or UNVERIFIED

class ScanCreate(BaseModel):
    target_url: str

class ScanOut(BaseModel):
    id: int
    business_id: int
    website_id: Optional[int] = None
    target_url: str
    status: str
    overall_score: int
    passed_count: int
    failed_count: int
    warning_count: int
    unknown_count: int
    critical_count: int
    high_count: int
    medium_count: int
    low_count: int
    scan_duration_ms: int
    error_message: Optional[str] = None
    created_at: datetime
    findings: List[ScanFindingOut] = []

    class Config:
        from_attributes = True

# Assessment Schemas
class AssessmentAnswerItem(BaseModel):
    question_id: str
    answer: str  # YES, NO, PARTIAL, NOT_APPLICABLE
    notes: Optional[str] = None

class AssessmentSubmit(BaseModel):
    answers: List[AssessmentAnswerItem]

class AssessmentResponseOut(BaseModel):
    id: int
    question_id: str
    category: str
    question_text: str
    answer: str
    risk_level: str
    business_impact: Optional[str] = None
    recommendation: Optional[str] = None
    nist_function: str
    nist_category: str
    is_addressed: bool
    notes: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True

# Incidents
class IncidentCreate(BaseModel):
    scenario_type: str
    title: str
    notes: Optional[str] = None

class IncidentUpdate(BaseModel):
    status: Optional[str] = None
    checklist_data: Optional[str] = None
    notes: Optional[str] = None

class IncidentOut(BaseModel):
    id: int
    scenario_type: str
    title: str
    status: str
    checklist_data: str
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

# Monitoring
class MonitoringTargetCreate(BaseModel):
    target_url: str
    check_interval_hours: int = 24

class MonitoringTargetOut(BaseModel):
    id: int
    business_id: int
    target_url: str
    check_interval_hours: int
    is_active: bool
    last_check_at: Optional[datetime] = None
    last_score: Optional[int] = None
    last_status: str
    created_at: datetime

    class Config:
        from_attributes = True

class MonitoringAlertOut(BaseModel):
    id: int
    monitoring_target_id: Optional[int] = None
    alert_type: str
    title: str
    message: str
    severity: str
    is_read: bool
    created_at: datetime

    class Config:
        from_attributes = True

# AI Assistant
class AIChatRequest(BaseModel):
    message: str
    conversation_id: Optional[int] = None
    context_data: Optional[Dict[str, Any]] = None

class AIChatResponse(BaseModel):
    conversation_id: int
    response: str
    provider: str
    is_fallback: bool
    configured: bool
    status_message: Optional[str] = None

class AIStatusResponse(BaseModel):
    status: str  # "checking", "connected", "unavailable"
    provider: str
    model: str
    configured: bool
    message: str

# Payment & Subscription Schemas
class PricingPlanOut(BaseModel):
    id: str  # FREE, PRO, BUSINESS
    name: str
    price: float
    currency: str = "INR"
    billing_cycle: str = "month"
    badge: Optional[str] = None
    features: List[str]
    is_active_for_business: bool = False

class PaymentConfigResponse(BaseModel):
    key_id: str
    currency: str = "INR"
    is_test_mode: bool = True
    plans: List[PricingPlanOut]

class CreateOrderRequest(BaseModel):
    plan_name: str

class CreateOrderResponse(BaseModel):
    order_id: str
    amount: int  # in paise for Razorpay
    amount_inr: float
    currency: str = "INR"
    plan_name: str
    key_id: str
    business_name: str
    user_email: str

class VerifyPaymentRequest(BaseModel):
    razorpay_order_id: str
    razorpay_payment_id: str
    razorpay_signature: str
    plan_name: str

class VerifyPaymentResponse(BaseModel):
    success: bool
    message: str
    plan_name: str
    status: str
    payment_id: str
    subscription_expires_at: Optional[datetime] = None

class PaymentFailureRequest(BaseModel):
    razorpay_order_id: Optional[str] = None
    error_code: Optional[str] = None
    error_description: Optional[str] = None

class SubscriptionStatusResponse(BaseModel):
    current_plan: str
    status: str
    expires_at: Optional[datetime] = None
    latest_payment_id: Optional[str] = None
    latest_payment_amount: Optional[float] = None
    latest_payment_date: Optional[datetime] = None
    available_plans: List[PricingPlanOut] = []

# Dashboard Overview
class DashboardOverviewOut(BaseModel):
    overall_score: int
    assessment_completion_percent: int
    active_findings_count: int
    critical_findings_count: int
    high_findings_count: int
    medium_findings_count: int
    low_findings_count: int
    website_status: str
    latest_scan: Optional[ScanOut] = None
    recent_activity: List[Dict[str, Any]] = []
    score_history: List[Dict[str, Any]] = []
    priority_actions: List[Dict[str, Any]] = []
