from datetime import datetime, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models.entities import Business, Scan, ScanFinding, Website, AuditLog
from app.schemas.schemas import ScanCreate, ScanOut, ScanFindingOut, FindingUpdateStatus
from app.api.deps import get_current_business
from app.services.web_scanner import WebSecurityScanner, extract_domain
from app.services.ssrf_validator import validate_url

router = APIRouter(prefix="/scanner", tags=["Website Security Scanner"])

@router.post("/scan", response_model=ScanOut)
def initiate_scan(
    scan_in: ScanCreate,
    business: Business = Depends(get_current_business),
    db: Session = Depends(get_db),
):
    target_url = scan_in.target_url.strip()
    if not target_url:
        raise HTTPException(status_code=400, detail="Target website URL is required.")

    # Validate against SSRF
    is_safe, error_or_url, primary_ip = validate_url(target_url)
    if not is_safe:
        # Audit SSRF attempt or invalid URL
        audit = AuditLog(
            business_id=business.id,
            user_id=business.owner_id,
            action="SCAN_BLOCKED_SSRF",
            details=f"Scan to '{target_url}' blocked: {error_or_url}",
        )
        db.add(audit)
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Security Policy Violation: {error_or_url}"
        )

    domain = extract_domain(error_or_url)

    # Find or create Website entry for the business
    website = db.query(Website).filter(
        Website.business_id == business.id,
        Website.domain == domain
    ).first()

    if not website:
        website = Website(
            business_id=business.id,
            domain=domain,
            url=error_or_url,
            verified=True,
        )
        db.add(website)
        db.commit()
        db.refresh(website)

    # Run the real non-invasive web security scanner
    scanner = WebSecurityScanner(error_or_url)
    results = scanner.run_all_checks()

    if not results.get("success"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=results.get("error", "Scan execution failed.")
        )

    counts = results.get("counts", {})
    new_scan = Scan(
        business_id=business.id,
        website_id=website.id,
        target_url=results.get("target_url", error_or_url),
        status="COMPLETED",
        overall_score=results.get("score", 0),
        passed_count=counts.get("passed", 0),
        failed_count=counts.get("failed", 0),
        warning_count=counts.get("warning", 0),
        unknown_count=counts.get("unknown", 0),
        critical_count=counts.get("critical", 0),
        high_count=counts.get("high", 0),
        medium_count=counts.get("medium", 0),
        low_count=counts.get("low", 0),
        scan_duration_ms=results.get("duration_ms", 0),
    )
    db.add(new_scan)
    db.commit()
    db.refresh(new_scan)

    # Persist findings
    for finding in results.get("findings", []):
        sf = ScanFinding(
            scan_id=new_scan.id,
            check_id=finding["check_id"],
            check_name=finding["check_name"],
            category=finding["category"],
            status=finding["status"],
            severity=finding["severity"],
            description=finding["description"],
            technical_evidence=finding.get("technical_evidence"),
            business_impact=finding.get("business_impact"),
            remediation=finding.get("remediation"),
            verification_status=finding.get("verification_status", "VERIFIED"),
            nist_function=finding.get("nist_function", "PROTECT"),
            nist_category=finding.get("nist_category", "PR.DS (Data Security)"),
        )
        db.add(sf)

    website.last_scanned_at = datetime.now(timezone.utc)
    
    # Audit log
    audit = AuditLog(
        business_id=business.id,
        user_id=business.owner_id,
        action="SCAN_COMPLETED",
        target_type="Scan",
        target_id=str(new_scan.id),
        details=f"Completed scan on {domain}. Score: {new_scan.overall_score}/100",
    )
    db.add(audit)
    db.commit()
    db.refresh(new_scan)

    return new_scan

@router.get("/scans", response_model=List[ScanOut])
def list_scans(
    limit: int = 20,
    business: Business = Depends(get_current_business),
    db: Session = Depends(get_db),
):
    scans = (
        db.query(Scan)
        .filter(Scan.business_id == business.id)
        .order_by(Scan.created_at.desc())
        .limit(limit)
        .all()
    )
    return scans

@router.get("/scans/{scan_id}", response_model=ScanOut)
def get_scan(
    scan_id: int,
    business: Business = Depends(get_current_business),
    db: Session = Depends(get_db),
):
    scan = (
        db.query(Scan)
        .filter(Scan.id == scan_id, Scan.business_id == business.id)
        .first()
    )
    if not scan:
        raise HTTPException(status_code=404, detail="Scan record not found or access denied.")
    return scan

@router.patch("/findings/{finding_id}/status", response_model=ScanFindingOut)
def update_finding_status(
    finding_id: int,
    status_in: FindingUpdateStatus,
    business: Business = Depends(get_current_business),
    db: Session = Depends(get_db),
):
    finding = (
        db.query(ScanFinding)
        .join(Scan, ScanFinding.scan_id == Scan.id)
        .filter(ScanFinding.id == finding_id, Scan.business_id == business.id)
        .first()
    )
    if not finding:
        raise HTTPException(status_code=404, detail="Finding not found or access denied.")

    # Business owner can mark as RESOLVED_BY_USER or UNVERIFIED
    # Note: Only technical reverification marks as technically VERIFIED
    new_status = status_in.verification_status
    if new_status not in ("RESOLVED_BY_USER", "UNVERIFIED"):
        raise HTTPException(status_code=400, detail="Invalid verification status update.")

    finding.verification_status = new_status
    db.commit()
    db.refresh(finding)
    return finding

@router.post("/findings/{finding_id}/reverify")
def reverify_finding(
    finding_id: int,
    business: Business = Depends(get_current_business),
    db: Session = Depends(get_db),
):
    """
    Re-runs the specific security check against the target host
    to technically verify whether the owner has successfully resolved it.
    """
    finding = (
        db.query(ScanFinding)
        .join(Scan, ScanFinding.scan_id == Scan.id)
        .filter(ScanFinding.id == finding_id, Scan.business_id == business.id)
        .first()
    )
    if not finding:
        raise HTTPException(status_code=404, detail="Finding not found.")

    scan = db.query(Scan).filter(Scan.id == finding.scan_id).first()
    if not scan:
        raise HTTPException(status_code=404, detail="Associated scan not found.")

    # Run fresh check on the host
    scanner = WebSecurityScanner(scan.target_url)
    fresh_results = scanner.run_all_checks()

    # Locate the matching check in the fresh results
    matched_fresh = None
    for item in fresh_results.get("findings", []):
        if item["check_id"] == finding.check_id:
            matched_fresh = item
            break

    if not matched_fresh:
        return {
            "verified_resolved": False,
            "message": "Could not execute targeted reverification check.",
            "current_finding": finding
        }

    is_now_passing = matched_fresh["status"] == "PASS"

    if is_now_passing:
        finding.status = "PASS"
        finding.verification_status = "VERIFIED"
        finding.technical_evidence = f"[RE-VERIFIED {datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M UTC')}]: " + matched_fresh["technical_evidence"]
        db.commit()
        db.refresh(finding)
        return {
            "verified_resolved": True,
            "message": f"Success: {finding.check_name} has been verified as RESOLVED and PASSING!",
            "finding": ScanFindingOut.from_orm(finding)
        }
    else:
        return {
            "verified_resolved": False,
            "message": f"Verification Check Failed: The vulnerability is still active. Technical evidence: {matched_fresh.get('technical_evidence')}",
            "finding": ScanFindingOut.from_orm(finding)
        }
