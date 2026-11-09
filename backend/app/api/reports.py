from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models.entities import Business, Scan, ScanFinding, AssessmentResponse
from app.api.deps import get_current_business
from app.services.pdf_generator import generate_security_report_pdf

router = APIRouter(prefix="/reports", tags=["Report Generation"])

@router.get("/download-pdf")
def download_security_pdf(
    scan_id: int = None,
    business: Business = Depends(get_current_business),
    db: Session = Depends(get_db),
):
    # Fetch scan
    if scan_id:
        scan = (
            db.query(Scan)
            .filter(Scan.id == scan_id, Scan.business_id == business.id)
            .first()
        )
    else:
        scan = (
            db.query(Scan)
            .filter(Scan.business_id == business.id)
            .order_by(Scan.created_at.desc())
            .first()
        )

    scan_data = None
    overall_score = 75
    target_url = business.website_url or "https://yourbusiness.com"

    if scan:
        overall_score = scan.overall_score
        target_url = scan.target_url
        findings = (
            db.query(ScanFinding)
            .filter(ScanFinding.scan_id == scan.id)
            .all()
        )
        scan_data = {
            "target_url": scan.target_url,
            "overall_score": scan.overall_score,
            "findings": [
                {
                    "check_id": f.check_id,
                    "check_name": f.check_name,
                    "category": f.category,
                    "status": f.status,
                    "severity": f.severity,
                    "description": f.description,
                    "technical_evidence": f.technical_evidence,
                    "business_impact": f.business_impact,
                    "remediation": f.remediation,
                    "nist_function": f.nist_function,
                }
                for f in findings
            ]
        }

    # Fetch assessment responses
    assessments = (
        db.query(AssessmentResponse)
        .filter(AssessmentResponse.business_id == business.id)
        .all()
    )
    assessment_data = [
        {
            "question_id": a.question_id,
            "category": a.category,
            "question_text": a.question_text,
            "answer": a.answer,
            "risk_level": a.risk_level,
            "business_impact": a.business_impact,
            "recommendation": a.recommendation,
            "nist_category": a.nist_category,
        }
        for a in assessments
    ]

    pdf_bytes = generate_security_report_pdf(
        business_name=business.name,
        target_url=target_url,
        scan_data=scan_data,
        assessment_data=assessment_data,
        overall_score=overall_score,
    )

    filename = f"SecurePilot_Report_{business.name.replace(' ', '_')}.pdf"
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f"attachment; filename=\"{filename}\"",
            "Cache-Control": "no-cache",
        }
    )
