from typing import Dict, Any, List
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models.entities import Business, Scan, ScanFinding, AssessmentResponse, AuditLog
from app.api.deps import get_current_business
from app.schemas.schemas import ScanOut

router = APIRouter(prefix="/dashboard", tags=["Security Dashboard"])

@router.get("/overview")
def get_dashboard_overview(
    business: Business = Depends(get_current_business),
    db: Session = Depends(get_db)
):
    # 1. Latest Scan
    latest_scan = (
        db.query(Scan)
        .filter(Scan.business_id == business.id)
        .order_by(Scan.created_at.desc())
        .first()
    )

    # 2. Assessment stats
    assessments = (
        db.query(AssessmentResponse)
        .filter(AssessmentResponse.business_id == business.id)
        .all()
    )
    from app.services.nist_assessment_data import ASSESSMENT_QUESTIONS
    total_q = len(ASSESSMENT_QUESTIONS)
    answered_q = len(assessments)
    assessment_pct = int((answered_q / total_q) * 100) if total_q > 0 else 0

    yes_q = sum(1 for a in assessments if a.answer == "YES")
    assessment_score = int((yes_q / answered_q) * 100) if answered_q > 0 else 70

    scan_score = latest_scan.overall_score if latest_scan else 75

    # Composite posture score: 60% technical verification + 40% policy/assessment
    if latest_scan and answered_q > 0:
        composite_score = int((scan_score * 0.6) + (assessment_score * 0.4))
    elif latest_scan:
        composite_score = scan_score
    elif answered_q > 0:
        composite_score = assessment_score
    else:
        composite_score = 65  # Base default pending first assessment/scan

    # 3. Active findings count
    critical_c = 0
    high_c = 0
    medium_c = 0
    low_c = 0

    priority_actions = []

    if latest_scan:
        findings = db.query(ScanFinding).filter(ScanFinding.scan_id == latest_scan.id).all()
        for f in findings:
            if f.status in ("FAIL", "WARNING"):
                if f.severity == "CRITICAL":
                    critical_c += 1
                elif f.severity == "HIGH":
                    high_c += 1
                elif f.severity == "MEDIUM":
                    medium_c += 1
                elif f.severity == "LOW":
                    low_c += 1

                priority_actions.append({
                    "id": f"scan_{f.id}",
                    "type": "TECHNICAL_VULNERABILITY",
                    "title": f.check_name,
                    "severity": f.severity,
                    "impact": f.business_impact,
                    "remediation": f.remediation,
                    "nist_function": f.nist_function,
                    "status": f.verification_status,
                })

    # Add questionnaire gaps to priority actions
    for a in assessments:
        if a.answer in ("NO", "PARTIAL"):
            if a.risk_level == "CRITICAL":
                critical_c += 1
            elif a.risk_level == "HIGH":
                high_c += 1
            elif a.risk_level == "MEDIUM":
                medium_c += 1

            priority_actions.append({
                "id": f"assess_{a.id}",
                "type": "GOVERNANCE_GAP",
                "title": f"{a.category}: {a.question_text[:70]}...",
                "severity": a.risk_level,
                "impact": a.business_impact,
                "remediation": a.recommendation,
                "nist_function": a.nist_function,
                "status": "SELF_REPORTED",
            })

    # Sort priority actions by severity
    sev_rank = {"CRITICAL": 0, "HIGH": 1, "MEDIUM": 2, "LOW": 3, "INFORMATIONAL": 4}
    priority_actions.sort(key=lambda x: sev_rank.get(x["severity"], 5))

    # 4. Past scans for score trend
    past_scans = (
        db.query(Scan)
        .filter(Scan.business_id == business.id)
        .order_by(Scan.created_at.asc())
        .limit(10)
        .all()
    )
    score_history = []
    if past_scans:
        for s in past_scans:
            score_history.append({
                "date": s.created_at.strftime("%b %d"),
                "score": s.overall_score,
                "passed": s.passed_count,
                "failed": s.failed_count,
            })
    else:
        # Initial baseline chart points
        score_history = [
            {"date": "Day 1", "score": composite_score, "passed": 8, "failed": 2}
        ]

    # 5. Recent Activity from Audit Logs
    recent_logs = (
        db.query(AuditLog)
        .filter(AuditLog.business_id == business.id)
        .order_by(AuditLog.created_at.desc())
        .limit(8)
        .all()
    )
    activity_list = [
        {
            "id": log.id,
            "action": log.action,
            "details": log.details,
            "timestamp": log.created_at.strftime("%Y-%m-%d %H:%M"),
        }
        for log in recent_logs
    ]

    total_active = critical_c + high_c + medium_c + low_c

    return {
        "overall_score": composite_score,
        "assessment_completion_percent": assessment_pct,
        "active_findings_count": total_active,
        "critical_findings_count": critical_c,
        "high_findings_count": high_c,
        "medium_findings_count": medium_c,
        "low_findings_count": low_c,
        "website_status": "SECURE" if (latest_scan and latest_scan.failed_count == 0) else ("ATTENTION" if (latest_scan and latest_scan.failed_count > 0) else "NOT_SCANNED"),
        "latest_scan": ScanOut.from_orm(latest_scan) if latest_scan else None,
        "score_history": score_history,
        "priority_actions": priority_actions[:10],
        "recent_activity": activity_list,
    }
