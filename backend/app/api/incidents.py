from typing import List, Dict, Any, Optional
import json
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models.entities import Business, IncidentRecord, AuditLog
from app.schemas.schemas import IncidentCreate, IncidentUpdate, IncidentOut
from app.api.deps import get_current_business

router = APIRouter(prefix="/incidents", tags=["Cyber Emergency Assistant"])

INCIDENT_SCENARIOS = {
    "email_compromise": {
        "id": "email_compromise",
        "title": "Business Email Account Compromised (BEC)",
        "severity": "CRITICAL",
        "description": "An attacker has gained unauthorized access to a business email inbox (Google Workspace, Office 365, etc.).",
        "steps": [
            {
                "id": "step_1",
                "phase": "Immediate Containment",
                "title": "Force Password Reset & Revoke Active Sessions",
                "instructions": "Log in to the email admin console (Google Admin or M365 Admin Center). Immediately reset the user's password and select 'Sign out of all web sessions / Revoke all tokens'.",
                "warning": "Do not delete the email account; doing so destroys critical forensic audit logs."
            },
            {
                "id": "step_2",
                "phase": "Access Audit",
                "title": "Inspect Mail Forwarding & Inbox Rules",
                "instructions": "Check for hidden mailbox forwarding rules, auto-delete rules, or RSS rules created by the attacker to intercept invoices or banking notices silently.",
                "warning": "Attackers commonly create a rule that moves emails containing words like 'invoice', 'wire', or 'password' directly into the Trash or RSS folder."
            },
            {
                "id": "step_3",
                "phase": "Enforce MFA",
                "title": "Enable Multi-Factor Authentication (MFA)",
                "instructions": "Enforce hardware or authenticator app-based MFA immediately for the affected user and all company admins.",
                "warning": "Do not rely solely on SMS codes if SIM-swapping is suspected."
            },
            {
                "id": "step_4",
                "phase": "Forensics & Communication",
                "title": "Preserve Login Logs & Notify Finance",
                "instructions": "Export admin audit logs showing IP addresses and timestamps of unauthorized access. Notify your internal finance department to halt any pending wires requested via email.",
                "warning": "Never approve banking changes received via email without verifying verbally over a trusted phone number."
            },
            {
                "id": "step_5",
                "phase": "Recovery",
                "title": "Client Advisory & Post-Incident Review",
                "instructions": "If the attacker sent phishing emails from the compromised inbox to clients or vendors, send an official advisory warning them to disregard suspicious links or invoice instructions.",
                "warning": "Advise recipients never to reply directly to the compromised thread."
            }
        ]
    },
    "website_hacked": {
        "id": "website_hacked",
        "title": "Website Hacked, Defaced, or Redirecting",
        "severity": "CRITICAL",
        "description": "Your website shows unauthorized content, malware warnings, or redirects visitors to foreign spam domains.",
        "steps": [
            {
                "id": "step_1",
                "phase": "Immediate Containment",
                "title": "Put Website into Maintenance Mode & Change Host Passwords",
                "instructions": "Enable maintenance mode at your CDN (Cloudflare) or web host to stop malicious redirects from affecting visitors. Change hosting control panel, SFTP, and database root passwords.",
                "warning": "Do not reboot or terminate the server if your team intends to collect volatile memory for forensic analysis."
            },
            {
                "id": "step_2",
                "phase": "Analysis",
                "title": "Review Modified Files & Web Shell Backdoors",
                "instructions": "Check recent file modifications on the server (`find . -mtime -3`). Inspect PHP/JS files for obfuscated code `base64_decode`, `eval()`, or newly uploaded files in upload directories.",
                "warning": "Attackers frequently leave multiple backdoors in different subfolders."
            },
            {
                "id": "step_3",
                "phase": "Eradication",
                "title": "Restore From Clean Offline Backup",
                "instructions": "Wipe the web root directory and restore from a known clean backup taken prior to the compromise date. Update the CMS core, theme, and all plugins to latest versions.",
                "warning": "Never restore over an infected directory without wiping it clean first."
            },
            {
                "id": "step_4",
                "phase": "Verification",
                "title": "Run Secure Pilot Health Check & Clear Blacklists",
                "instructions": "Run a full Secure Pilot scan to confirm TLS, HTTPS, and headers. Request review via Google Search Console to remove malware warning interstitials from Google search.",
                "warning": "Ensure security keys in wp-config.php or .env are regenerated."
            }
        ]
    },
    "ransomware": {
        "id": "ransomware",
        "title": "Ransomware Detected on Network / Workstation",
        "severity": "CRITICAL",
        "description": "Files have been encrypted with strange extensions, and a ransom note demands cryptocurrency payment.",
        "steps": [
            {
                "id": "step_1",
                "phase": "Immediate Containment",
                "title": "Isolate Affected Systems from Network",
                "instructions": "Immediately unplug ethernet cables and disable Wi-Fi on infected laptops and servers. DO NOT shut down or power off if you plan to recover encryption keys from memory.",
                "warning": "Disconnect network backup drives and cloud sync drives immediately to prevent backup destruction."
            },
            {
                "id": "step_2",
                "phase": "Assessment",
                "title": "Identify Ransomware Variant & Ransom Note",
                "instructions": "Take a photo of the ransom note and record the file extension. Use trusted tools like NoMoreRansom.org to determine if free decryptors exist.",
                "warning": "Do not contact the extortionists or pay a ransom before speaking with cyber insurance and law enforcement."
            },
            {
                "id": "step_3",
                "phase": "Authorities",
                "title": "Notify Cyber Insurance & Law Enforcement",
                "instructions": "Contact your cyber insurance broker immediately and file a report with the FBI IC3 (ic3.gov) or local national cybersecurity agency.",
                "warning": "Paying ransoms may violate international sanction laws (OFAC)."
            },
            {
                "id": "step_4",
                "phase": "Recovery",
                "title": "Rebuild Systems & Restore from Immutable Backups",
                "instructions": "Format all infected drives. Reinstall operating systems from clean media, then restore data from verified offline, immutable backups.",
                "warning": "Ensure the original vulnerability that granted attacker access is patched before reconnecting to the internet."
            }
        ]
    },
    "data_leak": {
        "id": "data_leak",
        "title": "Suspected Customer Data Leak or Database Exposure",
        "severity": "HIGH",
        "description": "Customer personal data, passwords, or order history are suspected to have been exposed publicly or exfiltrated.",
        "steps": [
            {
                "id": "step_1",
                "phase": "Containment",
                "title": "Close Public Cloud Storage Buckets / Open Ports",
                "instructions": "Check AWS S3, Google Cloud Storage, or Azure Blobs for public read permissions. Check firewall rules for open database ports (3306, 5432, 27017, 6379) exposed to 0.0.0.0/0.",
                "warning": "Immediately restrict database access to internal VPC IPs only."
            },
            {
                "id": "step_2",
                "phase": "Forensics",
                "title": "Determine Scope of Compromised Records",
                "instructions": "Examine database audit query logs and access timestamps to identify what data tables were downloaded and the number of affected individuals.",
                "warning": "Preserve all raw log files for compliance and legal review."
            },
            {
                "id": "step_3",
                "phase": "Legal",
                "title": "Consult Legal Counsel for Breach Notification Laws",
                "instructions": "Check local data privacy regulations (GDPR 72-hour window, CCPA, state breach notification laws) to determine reporting deadlines.",
                "warning": "Do not delay breach notifications beyond statutory limits."
            },
            {
                "id": "step_4",
                "phase": "Remediation",
                "title": "Force Password Resets & Implement Encryption",
                "instructions": "Invalidate all customer session cookies and send password reset requests. Enable AES-256 database column encryption.",
                "warning": "Provide clear, transparent instructions for affected customers."
            }
        ]
    },
    "suspicious_payment": {
        "id": "suspicious_payment",
        "title": "Suspicious Payment / Fraudulent Invoice Wire",
        "severity": "HIGH",
        "description": "An urgent email requested a sudden change in vendor banking details or an unauthorized money transfer occurred.",
        "steps": [
            {
                "id": "step_1",
                "phase": "Immediate Action",
                "title": "Contact Originating Bank Wire Fraud Desk",
                "instructions": "Call your bank's commercial wire fraud department immediately (within 24-48 hours). Request a 'Wire Recall' and ask for their SWIFT / Fedwire recall protocol.",
                "warning": "Every hour counts in recovering fraudulent wire transfers."
            },
            {
                "id": "step_2",
                "phase": "Out-of-Band Verification",
                "title": "Verify Vendor Directly via Known Telephone Number",
                "instructions": "Call the known vendor executive using a phone number from an old paper contract or established records. NEVER use the phone number printed on the suspicious invoice.",
                "warning": "Attackers often supply their own fake customer service phone numbers in fraudulent emails."
            },
            {
                "id": "step_3",
                "phase": "Law Enforcement",
                "title": "File IC3 Rapid Response Complaint",
                "instructions": "Submit a detailed complaint at IC3.gov. Mention 'Business Email Compromise' and wire details to initiate the FBI Financial Fraud Kill Chain (FFKC).",
                "warning": "Provide the exact SWIFT reference number, destination account, and beneficiary name."
            }
        ]
    },
    "device_stolen": {
        "id": "device_stolen",
        "title": "Employee Laptop, Smartphone, or Tablet Stolen",
        "severity": "MEDIUM",
        "description": "A company workstation or mobile device containing corporate data or saved logins has been lost or stolen.",
        "steps": [
            {
                "id": "step_1",
                "phase": "Remote Lock",
                "title": "Trigger MDM Remote Wipe / Lock",
                "instructions": "Use your Mobile Device Management tool (Apple Business Manager, Microsoft Intune, Google Endpoint) to send an immediate remote wipe and lock command.",
                "warning": "Do not unenroll the device until the wipe command is confirmed executed."
            },
            {
                "id": "step_2",
                "phase": "Credential Revocation",
                "title": "Revoke SSO and App Sessions",
                "instructions": "Invalidate the user's Google Workspace, Slack, VPN, and GitHub access tokens. Reset all saved browser passwords.",
                "warning": "Cached browser cookies can bypass passwords on stolen laptops if not revoked from the server."
            },
            {
                "id": "step_3",
                "phase": "Hardware",
                "title": "Report Serial Number to Police & Insurance",
                "instructions": "File a local police report with the hardware serial number and MAC address to substantiate cyber insurance or asset claims.",
                "warning": "Retain police report number for business asset records."
            }
        ]
    }
}

@router.get("/scenarios")
def list_scenarios():
    return list(INCIDENT_SCENARIOS.values())

@router.get("/records", response_model=List[IncidentOut])
def get_incident_records(
    business: Business = Depends(get_current_business),
    db: Session = Depends(get_db)
):
    records = (
        db.query(IncidentRecord)
        .filter(IncidentRecord.business_id == business.id)
        .order_by(IncidentRecord.created_at.desc())
        .all()
    )
    return records

@router.post("/records", response_model=IncidentOut)
def create_incident_record(
    incident_in: IncidentCreate,
    business: Business = Depends(get_current_business),
    db: Session = Depends(get_db)
):
    new_inc = IncidentRecord(
        business_id=business.id,
        scenario_type=incident_in.scenario_type,
        title=incident_in.title,
        status="OPEN",
        checklist_data="{}",
        notes=incident_in.notes or "",
    )
    db.add(new_inc)

    audit = AuditLog(
        business_id=business.id,
        user_id=business.owner_id,
        action="INCIDENT_RECORD_CREATED",
        details=f"Opened incident response workflow for '{incident_in.title}'.",
    )
    db.add(audit)
    db.commit()
    db.refresh(new_inc)
    return new_inc

@router.patch("/records/{incident_id}", response_model=IncidentOut)
def update_incident_record(
    incident_id: int,
    update_in: IncidentUpdate,
    business: Business = Depends(get_current_business),
    db: Session = Depends(get_db)
):
    record = (
        db.query(IncidentRecord)
        .filter(IncidentRecord.id == incident_id, IncidentRecord.business_id == business.id)
        .first()
    )
    if not record:
        raise HTTPException(status_code=404, detail="Incident record not found.")

    if update_in.status:
        record.status = update_in.status
    if update_in.checklist_data:
        record.checklist_data = update_in.checklist_data
    if update_in.notes is not None:
        record.notes = update_in.notes

    db.commit()
    db.refresh(record)
    return record
