from datetime import datetime, timezone, timedelta
from app.core.database import SessionLocal, Base, engine
from app.core.security import get_password_hash
from app.models.entities import (
    User, Business, Website, Scan, ScanFinding, AssessmentResponse, MonitoringTarget, MonitoringAlert, AuditLog
)

def seed_demo_data():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        demo_user = db.query(User).filter(User.email == "demo@securepilot.com").first()
        if demo_user:
            print("Demo user already exists.")
            return

        print("Seeding initial demo data for Secure Pilot...")
        # 1. User
        user = User(
            email="demo@securepilot.com",
            full_name="Sarah Jenkins",
            hashed_password=get_password_hash("Password123!"),
            is_active=True,
        )
        db.add(user)
        db.commit()
        db.refresh(user)

        # 2. Business
        business = Business(
            name="Apex Retail Solutions",
            industry="E-Commerce & Retail",
            website_url="https://apexretail.example.com",
            size="11-50",
            employees_count=18,
            hosting_provider="Cloudflare + AWS",
            email_provider="Google Workspace",
            uses_online_payments=True,
            stores_customer_data=True,
            mfa_enabled=True,
            regular_backups=True,
            antivirus_installed=True,
            onboarding_completed=True,
            owner_id=user.id,
        )
        db.add(business)
        db.commit()
        db.refresh(business)

        # 3. Website
        website = Website(
            business_id=business.id,
            domain="apexretail.example.com",
            url="https://apexretail.example.com",
            verified=True,
            last_scanned_at=datetime.now(timezone.utc),
        )
        db.add(website)
        db.commit()
        db.refresh(website)

        # 4. Initial Scan
        scan = Scan(
            business_id=business.id,
            website_id=website.id,
            target_url="https://apexretail.example.com",
            status="COMPLETED",
            overall_score=82,
            passed_count=6,
            failed_count=1,
            warning_count=2,
            unknown_count=0,
            critical_count=0,
            high_count=1,
            medium_count=1,
            low_count=1,
            scan_duration_ms=840,
        )
        db.add(scan)
        db.commit()
        db.refresh(scan)

        # Findings
        findings = [
            ScanFinding(
                scan_id=scan.id,
                check_id="HTTPS_ENFORCEMENT",
                check_name="HTTPS Support & Automatic Redirection",
                category="HTTPS",
                status="PASS",
                severity="LOW",
                description="The website serves traffic securely over HTTPS and redirects unencrypted HTTP traffic.",
                technical_evidence="HTTP status 301 to HTTPS. HTTPS connection succeeded with TLS 1.3.",
                business_impact="Customer logins and payment forms are encrypted in transit.",
                remediation="Maintain existing redirection configuration.",
                nist_function="PROTECT",
                nist_category="PR.DS (Data Security)",
            ),
            ScanFinding(
                scan_id=scan.id,
                check_id="TLS_CERT_VALIDITY",
                check_name="TLS/SSL Certificate Verification",
                category="SSL_TLS",
                status="PASS",
                severity="LOW",
                description="TLS/SSL certificate is valid and active with 68 days before renewal.",
                technical_evidence="Issuer: Let's Encrypt Authority. TLS 1.3 cipher: TLS_AES_256_GCM_SHA384.",
                business_impact="Customer browsers establish verified encrypted communication.",
                remediation="Ensure automated ACME certbot renewal continues functioning.",
                nist_function="PROTECT",
                nist_category="PR.DS (Data Security)",
            ),
            ScanFinding(
                scan_id=scan.id,
                check_id="HEADER_CSP",
                check_name="Content-Security-Policy (CSP)",
                category="HEADERS",
                status="WARNING",
                severity="MEDIUM",
                description="No Content-Security-Policy header detected in server responses.",
                technical_evidence="Header 'Content-Security-Policy' is absent.",
                business_impact="Leaves the site susceptible to Cross-Site Scripting (XSS) and rogue script injection.",
                remediation="Implement a Content-Security-Policy header specifying trusted script and style sources.",
                nist_function="PROTECT",
                nist_category="PR.PT (Platform Security)",
            ),
            ScanFinding(
                scan_id=scan.id,
                check_id="EMAIL_AUTH_DMARC",
                check_name="DMARC Policy Enforcement",
                category="EMAIL_AUTH",
                status="FAIL",
                severity="HIGH",
                description="No DMARC record found at _dmarc.apexretail.example.com.",
                technical_evidence="DNS query for TXT record at _dmarc.apexretail.example.com returned NXDOMAIN.",
                business_impact="Unauthorized senders can spoof executive emails to commit invoice fraud and phishing against clients.",
                remediation="Add a TXT record for '_dmarc': 'v=DMARC1; p=quarantine; rua=mailto:dmarc@apexretail.com;'.",
                nist_function="PROTECT",
                nist_category="PR.PT (Platform Security)",
            ),
        ]
        for f in findings:
            db.add(f)

        # 5. Assessment responses
        assessments = [
            AssessmentResponse(
                business_id=business.id,
                question_id="q_mfa",
                category="Access Control",
                question_text="Is Multi-Factor Authentication (MFA / 2FA) enabled for all critical accounts?",
                answer="YES",
                risk_level="INFORMATIONAL",
                business_impact="Significantly reduces automated credential theft.",
                recommendation="Continue enforcing hardware or authenticator app MFA.",
                nist_function="PROTECT",
                nist_category="PR.AA (Identity & Access Control)",
            ),
            AssessmentResponse(
                business_id=business.id,
                question_id="q_backups",
                category="Data Resiliency",
                question_text="Do you maintain automated daily or weekly backups stored in an isolated, immutable location?",
                answer="YES",
                risk_level="INFORMATIONAL",
                business_impact="Guarantees business continuity against ransomware extortion.",
                recommendation="Perform quarterly restoration drills.",
                nist_function="RECOVER",
                nist_category="RC.RP (Recovery Planning)",
            ),
            AssessmentResponse(
                business_id=business.id,
                question_id="q_incident_plan",
                category="Incident Response",
                question_text="Do you have a written cyber incident response guide with emergency contacts?",
                answer="PARTIAL",
                risk_level="MEDIUM",
                business_impact="Delays containment during active ransomware or data breach events.",
                recommendation="Document key escalation contacts and keep a printed physical copy.",
                nist_function="RESPOND",
                nist_category="RS.MA (Incident Management)",
            )
        ]
        for a in assessments:
            db.add(a)

        # 6. Monitoring target
        target = MonitoringTarget(
            business_id=business.id,
            target_url="https://apexretail.example.com",
            check_interval_hours=24,
            is_active=True,
            last_score=82,
            last_status="HEALTHY",
            last_check_at=datetime.now(timezone.utc),
        )
        db.add(target)

        # 7. Audit Log
        audit = AuditLog(
            business_id=business.id,
            user_id=user.id,
            action="INITIAL_SETUP",
            details="Demo business account initialized with baseline security scan.",
        )
        db.add(audit)
        db.commit()
        print("Demo seed completed successfully!")

    finally:
        db.close()

if __name__ == "__main__":
    seed_demo_data()
