from typing import Dict, Any, List
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models.entities import Business, Scan, ScanFinding, AssessmentResponse
from app.api.deps import get_current_business
from app.services.nist_assessment_data import NIST_FUNCTIONS_DATA

router = APIRouter(prefix="/nist", tags=["NIST CSF 2.0"])

@router.get("/overview")
def get_nist_overview(
    business: Business = Depends(get_current_business),
    db: Session = Depends(get_db)
):
    # Fetch scan findings and assessment responses for mapping
    latest_scan = (
        db.query(Scan)
        .filter(Scan.business_id == business.id)
        .order_by(Scan.created_at.desc())
        .first()
    )
    findings = []
    if latest_scan:
        findings = db.query(ScanFinding).filter(ScanFinding.scan_id == latest_scan.id).all()

    assessments = (
        db.query(AssessmentResponse)
        .filter(AssessmentResponse.business_id == business.id)
        .all()
    )

    result_functions = []
    for fn_key, fn_meta in NIST_FUNCTIONS_DATA.items():
        fn_findings = [f for f in findings if f.nist_function == fn_key]
        fn_assessments = [a for a in assessments if a.nist_function == fn_key]

        # Calculate function maturity score (0-100)
        total_items = len(fn_findings) + len(fn_assessments)
        passed_items = sum(1 for f in fn_findings if f.status == "PASS") + sum(1 for a in fn_assessments if a.answer == "YES")
        
        if total_items > 0:
            maturity_score = int((passed_items / total_items) * 100)
        else:
            maturity_score = 50  # Baseline neutral

        result_functions.append({
            "key": fn_key,
            "title": fn_meta["title"],
            "description": fn_meta["description"],
            "color": fn_meta["color"],
            "icon": fn_meta["icon"],
            "categories": fn_meta["categories"],
            "maturity_score": maturity_score,
            "total_items": total_items,
            "passed_items": passed_items,
            "active_gaps": [
                {"source": "SCAN", "title": f.check_name, "severity": f.severity, "desc": f.description}
                for f in fn_findings if f.status in ("FAIL", "WARNING")
            ] + [
                {"source": "ASSESSMENT", "title": a.category, "severity": a.risk_level, "desc": a.question_text}
                for a in fn_assessments if a.answer in ("NO", "PARTIAL")
            ]
        })

    return {
        "framework_version": "NIST CSF 2.0",
        "functions": result_functions,
        "disclaimer": "Secure Pilot aligns security posture indicators with NIST CSF 2.0 for risk prioritization. It does not certify official government compliance."
    }
