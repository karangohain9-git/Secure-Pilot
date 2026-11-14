from datetime import datetime, timezone
import json
from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey, Text, Float
from sqlalchemy.orm import relationship
from app.core.database import Base

def utc_now():
    return datetime.now(timezone.utc)

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    full_name = Column(String(255), nullable=True)
    hashed_password = Column(String(255), nullable=False)
    is_active = Column(Boolean, default=True)
    is_superuser = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), default=utc_now)
    updated_at = Column(DateTime(timezone=True), default=utc_now, onupdate=utc_now)

    businesses = relationship("Business", back_populates="owner", cascade="all, delete-orphan")
    conversations = relationship("AIConversation", back_populates="user", cascade="all, delete-orphan")

class Business(Base):
    __tablename__ = "businesses"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    industry = Column(String(100), nullable=True)
    website_url = Column(String(255), nullable=True)
    size = Column(String(50), nullable=True)  # solo, 2-10, 11-50, 51-200
    employees_count = Column(Integer, nullable=True)
    hosting_provider = Column(String(100), nullable=True)
    email_provider = Column(String(100), nullable=True)
    uses_online_payments = Column(Boolean, default=False)
    stores_customer_data = Column(Boolean, default=False)
    mfa_enabled = Column(Boolean, default=False)
    regular_backups = Column(Boolean, default=False)
    antivirus_installed = Column(Boolean, default=False)
    onboarding_completed = Column(Boolean, default=False)

    # Subscription & Plan
    subscription_plan = Column(String(50), default="FREE")  # FREE, PRO, BUSINESS
    subscription_status = Column(String(50), default="ACTIVE")  # ACTIVE, CANCELLED, EXPIRED
    subscription_expires_at = Column(DateTime(timezone=True), nullable=True)
    
    owner_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    created_at = Column(DateTime(timezone=True), default=utc_now)
    updated_at = Column(DateTime(timezone=True), default=utc_now, onupdate=utc_now)

    owner = relationship("User", back_populates="businesses")
    websites = relationship("Website", back_populates="business", cascade="all, delete-orphan")
    scans = relationship("Scan", back_populates="business", cascade="all, delete-orphan")
    assessment_responses = relationship("AssessmentResponse", back_populates="business", cascade="all, delete-orphan")
    incidents = relationship("IncidentRecord", back_populates="business", cascade="all, delete-orphan")
    monitoring_targets = relationship("MonitoringTarget", back_populates="business", cascade="all, delete-orphan")
    monitoring_alerts = relationship("MonitoringAlert", back_populates="business", cascade="all, delete-orphan")
    audit_logs = relationship("AuditLog", back_populates="business", cascade="all, delete-orphan")
    subscriptions = relationship("SubscriptionPayment", back_populates="business", cascade="all, delete-orphan")

class Website(Base):
    __tablename__ = "websites"

    id = Column(Integer, primary_key=True, index=True)
    business_id = Column(Integer, ForeignKey("businesses.id"), nullable=False, index=True)
    domain = Column(String(255), nullable=False)
    url = Column(String(512), nullable=False)
    verified = Column(Boolean, default=True)  # Passive scans allowed
    verification_token = Column(String(64), nullable=True)
    last_scanned_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utc_now)

    business = relationship("Business", back_populates="websites")
    scans = relationship("Scan", back_populates="website", cascade="all, delete-orphan")

class Scan(Base):
    __tablename__ = "scans"

    id = Column(Integer, primary_key=True, index=True)
    business_id = Column(Integer, ForeignKey("businesses.id"), nullable=False, index=True)
    website_id = Column(Integer, ForeignKey("websites.id"), nullable=True, index=True)
    target_url = Column(String(512), nullable=False)
    status = Column(String(50), default="COMPLETED")  # PENDING, RUNNING, COMPLETED, FAILED
    overall_score = Column(Integer, default=0)  # 0 to 100
    
    passed_count = Column(Integer, default=0)
    failed_count = Column(Integer, default=0)
    warning_count = Column(Integer, default=0)
    unknown_count = Column(Integer, default=0)
    
    critical_count = Column(Integer, default=0)
    high_count = Column(Integer, default=0)
    medium_count = Column(Integer, default=0)
    low_count = Column(Integer, default=0)
    
    scan_duration_ms = Column(Integer, default=0)
    error_message = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utc_now)

    business = relationship("Business", back_populates="scans")
    website = relationship("Website", back_populates="scans")
    findings = relationship("ScanFinding", back_populates="scan", cascade="all, delete-orphan")

class ScanFinding(Base):
    __tablename__ = "scan_findings"

    id = Column(Integer, primary_key=True, index=True)
    scan_id = Column(Integer, ForeignKey("scans.id"), nullable=False, index=True)
    check_id = Column(String(100), nullable=False)
    check_name = Column(String(255), nullable=False)
    category = Column(String(100), nullable=False)  # HTTPS, SSL_TLS, HEADERS, HSTS, DNS, EMAIL_AUTH, EXPOSURE
    status = Column(String(50), nullable=False)     # PASS, FAIL, WARNING, UNKNOWN, NOT_APPLICABLE
    severity = Column(String(50), nullable=False)   # CRITICAL, HIGH, MEDIUM, LOW, INFORMATIONAL
    description = Column(Text, nullable=False)
    technical_evidence = Column(Text, nullable=True)
    business_impact = Column(Text, nullable=True)
    remediation = Column(Text, nullable=True)
    verification_status = Column(String(50), default="VERIFIED")  # VERIFIED, UNVERIFIED, RESOLVED_BY_USER
    nist_function = Column(String(50), default="PROTECT")         # GOVERN, IDENTIFY, PROTECT, DETECT, RESPOND, RECOVER
    nist_category = Column(String(100), default="PR.DS (Data Security)")
    created_at = Column(DateTime(timezone=True), default=utc_now)

    scan = relationship("Scan", back_populates="findings")

class AssessmentResponse(Base):
    __tablename__ = "assessment_responses"

    id = Column(Integer, primary_key=True, index=True)
    business_id = Column(Integer, ForeignKey("businesses.id"), nullable=False, index=True)
    question_id = Column(String(100), nullable=False)
    category = Column(String(100), nullable=False)
    question_text = Column(Text, nullable=False)
    answer = Column(String(50), nullable=False)  # YES, NO, PARTIAL, NOT_APPLICABLE
    risk_level = Column(String(50), nullable=False)  # CRITICAL, HIGH, MEDIUM, LOW, INFORMATIONAL
    business_impact = Column(Text, nullable=True)
    recommendation = Column(Text, nullable=True)
    nist_function = Column(String(50), nullable=False)
    nist_category = Column(String(100), nullable=False)
    is_addressed = Column(Boolean, default=False)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utc_now)
    updated_at = Column(DateTime(timezone=True), default=utc_now, onupdate=utc_now)

    business = relationship("Business", back_populates="assessment_responses")

class IncidentRecord(Base):
    __tablename__ = "incident_records"

    id = Column(Integer, primary_key=True, index=True)
    business_id = Column(Integer, ForeignKey("businesses.id"), nullable=False, index=True)
    scenario_type = Column(String(100), nullable=False)
    title = Column(String(255), nullable=False)
    status = Column(String(50), default="OPEN")  # OPEN, IN_PROGRESS, RESOLVED
    checklist_data = Column(Text, default="{}")   # JSON tracking completed steps
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utc_now)
    updated_at = Column(DateTime(timezone=True), default=utc_now, onupdate=utc_now)

    business = relationship("Business", back_populates="incidents")

class MonitoringTarget(Base):
    __tablename__ = "monitoring_targets"

    id = Column(Integer, primary_key=True, index=True)
    business_id = Column(Integer, ForeignKey("businesses.id"), nullable=False, index=True)
    target_url = Column(String(512), nullable=False)
    check_interval_hours = Column(Integer, default=24)
    is_active = Column(Boolean, default=True)
    last_check_at = Column(DateTime(timezone=True), nullable=True)
    last_score = Column(Integer, nullable=True)
    last_status = Column(String(50), default="HEALTHY")
    created_at = Column(DateTime(timezone=True), default=utc_now)

    business = relationship("Business", back_populates="monitoring_targets")
    alerts = relationship("MonitoringAlert", back_populates="target", cascade="all, delete-orphan")

class MonitoringAlert(Base):
    __tablename__ = "monitoring_alerts"

    id = Column(Integer, primary_key=True, index=True)
    business_id = Column(Integer, ForeignKey("businesses.id"), nullable=False, index=True)
    monitoring_target_id = Column(Integer, ForeignKey("monitoring_targets.id"), nullable=True, index=True)
    alert_type = Column(String(100), nullable=False)
    title = Column(String(255), nullable=False)
    message = Column(Text, nullable=False)
    severity = Column(String(50), default="MEDIUM")
    is_read = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), default=utc_now)

    business = relationship("Business", back_populates="monitoring_alerts")
    target = relationship("MonitoringTarget", back_populates="alerts")

class AIConversation(Base):
    __tablename__ = "ai_conversations"

    id = Column(Integer, primary_key=True, index=True)
    business_id = Column(Integer, ForeignKey("businesses.id"), nullable=False, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    title = Column(String(255), default="Cybersecurity Consultation")
    created_at = Column(DateTime(timezone=True), default=utc_now)
    updated_at = Column(DateTime(timezone=True), default=utc_now, onupdate=utc_now)

    user = relationship("User", back_populates="conversations")
    messages = relationship("AIMessage", back_populates="conversation", cascade="all, delete-orphan")

class AIMessage(Base):
    __tablename__ = "ai_messages"

    id = Column(Integer, primary_key=True, index=True)
    conversation_id = Column(Integer, ForeignKey("ai_conversations.id"), nullable=False, index=True)
    role = Column(String(50), nullable=False)  # user or assistant
    content = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utc_now)

    conversation = relationship("AIConversation", back_populates="messages")

class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    business_id = Column(Integer, ForeignKey("businesses.id"), nullable=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True, index=True)
    action = Column(String(100), nullable=False)
    target_type = Column(String(100), nullable=True)
    target_id = Column(String(100), nullable=True)
    ip_address = Column(String(50), nullable=True)
    details = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utc_now)

    business = relationship("Business", back_populates="audit_logs")

class SubscriptionPayment(Base):
    __tablename__ = "subscription_payments"

    id = Column(Integer, primary_key=True, index=True)
    business_id = Column(Integer, ForeignKey("businesses.id"), nullable=False, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    plan_name = Column(String(50), nullable=False)  # "FREE", "PRO", "BUSINESS"
    billing_cycle = Column(String(20), default="monthly")  # "monthly"
    amount = Column(Float, nullable=False)  # 0.0, 499.0, 999.0
    currency = Column(String(10), default="INR")
    razorpay_order_id = Column(String(100), nullable=True, index=True)
    razorpay_payment_id = Column(String(100), nullable=True, index=True)
    razorpay_signature = Column(String(255), nullable=True)
    status = Column(String(50), default="PENDING")  # "PENDING", "SUCCESS", "FAILED", "CANCELLED"
    error_reason = Column(Text, nullable=True)
    started_at = Column(DateTime(timezone=True), default=utc_now)
    expires_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utc_now)
    updated_at = Column(DateTime(timezone=True), default=utc_now, onupdate=utc_now)

    business = relationship("Business", back_populates="subscriptions")
    user = relationship("User")

