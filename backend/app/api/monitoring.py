from datetime import datetime, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models.entities import Business, MonitoringTarget, MonitoringAlert, Scan
from app.schemas.schemas import MonitoringTargetCreate, MonitoringTargetOut, MonitoringAlertOut
from app.api.deps import get_current_business
from app.services.ssrf_validator import validate_url
from app.services.web_scanner import WebSecurityScanner

router = APIRouter(prefix="/monitoring", tags=["Continuous Monitoring"])

@router.get("/targets", response_model=List[MonitoringTargetOut])
def list_targets(
    business: Business = Depends(get_current_business),
    db: Session = Depends(get_db)
):
    return (
        db.query(MonitoringTarget)
        .filter(MonitoringTarget.business_id == business.id)
        .all()
    )

@router.post("/targets", response_model=MonitoringTargetOut)
def add_monitoring_target(
    target_in: MonitoringTargetCreate,
    business: Business = Depends(get_current_business),
    db: Session = Depends(get_db)
):
    url = target_in.target_url.strip()
    is_safe, error_or_url, _ = validate_url(url)
    if not is_safe:
        raise HTTPException(status_code=400, detail=f"Target URL validation failed: {error_or_url}")

    existing = (
        db.query(MonitoringTarget)
        .filter(
            MonitoringTarget.business_id == business.id,
            MonitoringTarget.target_url == error_or_url
        )
        .first()
    )
    if existing:
        return existing

    new_target = MonitoringTarget(
        business_id=business.id,
        target_url=error_or_url,
        check_interval_hours=target_in.check_interval_hours,
        is_active=True,
        last_status="ACTIVE",
    )
    db.add(new_target)
    db.commit()
    db.refresh(new_target)
    return new_target

@router.get("/alerts", response_model=List[MonitoringAlertOut])
def get_monitoring_alerts(
    business: Business = Depends(get_current_business),
    db: Session = Depends(get_db)
):
    alerts = (
        db.query(MonitoringAlert)
        .filter(MonitoringAlert.business_id == business.id)
        .order_by(MonitoringAlert.created_at.desc())
        .limit(50)
        .all()
    )
    return alerts

@router.post("/targets/{target_id}/check")
def trigger_target_recheck(
    target_id: int,
    business: Business = Depends(get_current_business),
    db: Session = Depends(get_db)
):
    target = (
        db.query(MonitoringTarget)
        .filter(MonitoringTarget.id == target_id, MonitoringTarget.business_id == business.id)
        .first()
    )
    if not target:
        raise HTTPException(status_code=404, detail="Monitoring target not found.")

    scanner = WebSecurityScanner(target.target_url)
    results = scanner.run_all_checks()

    score = results.get("score", 0)
    prev_score = target.last_score

    target.last_check_at = datetime.now(timezone.utc)
    target.last_score = score
    target.last_status = "HEALTHY" if score >= 75 else "ATTENTION_NEEDED"

    # Detect score deterioration and trigger alert
    if prev_score is not None and score < prev_score - 10:
        alert = MonitoringAlert(
            business_id=business.id,
            monitoring_target_id=target.id,
            alert_type="SCORE_DEGRADATION",
            title=f"Security Posture Score Dropped on {target.target_url}",
            message=f"Score decreased from {prev_score} to {score}. New potential misconfigurations were detected.",
            severity="HIGH",
        )
        db.add(alert)

    db.commit()
    db.refresh(target)

    return {
        "success": True,
        "target_url": target.target_url,
        "new_score": score,
        "previous_score": prev_score,
        "status": target.last_status,
        "findings_count": len(results.get("findings", [])),
    }
