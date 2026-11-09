from typing import List, Dict, Any

NIST_FUNCTIONS_DATA = {
    "GOVERN": {
        "title": "Govern (GV)",
        "description": "Establish and monitor the organization's cybersecurity risk management strategy, expectations, and policy.",
        "icon": "ShieldCheck",
        "color": "#3B82F6",
        "categories": [
            {"code": "GV.OC", "name": "Organizational Context", "desc": "Understanding mission, stakeholder needs, and legal obligations."},
            {"code": "GV.RM", "name": "Risk Management Strategy", "desc": "Priorities, risk tolerance, and appetite established."},
            {"code": "GV.PO", "name": "Policy", "desc": "Security expectations documented and communicated."},
            {"code": "GV.SC", "name": "Supply Chain Risk", "desc": "Supplier, hosting, and partner cyber risks managed."},
        ]
    },
    "IDENTIFY": {
        "title": "Identify (ID)",
        "description": "Determine the current cybersecurity risk to the organization's assets, data, and systems.",
        "icon": "Search",
        "color": "#06B6D4",
        "categories": [
            {"code": "ID.AM", "name": "Asset Management", "desc": "Inventory of computers, servers, cloud accounts, and data."},
            {"code": "ID.RA", "name": "Risk Assessment", "desc": "Identification of vulnerabilities and potential threat impact."},
            {"code": "ID.IM", "name": "Improvement", "desc": "Learning from past assessments and audits."},
        ]
    },
    "PROTECT": {
        "title": "Protect (PR)",
        "description": "Use safeguards to prevent or reduce the impact of cybersecurity threats.",
        "icon": "Lock",
        "color": "#10B981",
        "categories": [
            {"code": "PR.AA", "name": "Identity & Access Control", "desc": "Multi-factor authentication, strong passwords, and least privilege."},
            {"code": "PR.AT", "name": "Awareness & Training", "desc": "Teaching employees to spot phishing and social engineering."},
            {"code": "PR.DS", "name": "Data Security", "desc": "Encrypting data in transit (HTTPS) and at rest, secure disposal."},
            {"code": "PR.PS", "name": "Platform Security", "desc": "Hardened servers, firewalls, and patching software regularly."},
        ]
    },
    "DETECT": {
        "title": "Detect (DE)",
        "description": "Find and analyze possible cybersecurity attacks and compromises quickly.",
        "icon": "Activity",
        "color": "#F59E0B",
        "categories": [
            {"code": "DE.CM", "name": "Continuous Monitoring", "desc": "Checking website health, certificates, and logging abnormalities."},
            {"code": "DE.AE", "name": "Adverse Event Analysis", "desc": "Investigating suspicious logins, spam spikes, or site defacements."},
        ]
    },
    "RESPOND": {
        "title": "Respond (RS)",
        "description": "Take action regarding a detected cybersecurity incident.",
        "icon": "AlertTriangle",
        "color": "#EF4444",
        "categories": [
            {"code": "RS.MA", "name": "Incident Management", "desc": "Triage, containment protocols, and emergency escalation."},
            {"code": "RS.CO", "name": "Communication", "desc": "Informing internal teams, legal counsel, customers, and banks."},
            {"code": "RS.AN", "name": "Analysis & Containment", "desc": "Isolating compromised accounts and capturing forensic evidence."},
        ]
    },
    "RECOVER": {
        "title": "Recover (RC)",
        "description": "Restore assets and operations that were impacted by a cybersecurity incident.",
        "icon": "RefreshCw",
        "color": "#8B5CF6",
        "categories": [
            {"code": "RC.RP", "name": "Recovery Planning", "desc": "Restoring databases and systems from verified offline backups."},
            {"code": "RC.CO", "name": "Recovery Communication", "desc": "Coordinating public recovery disclosures and customer trust rebuilding."},
        ]
    }
}

ASSESSMENT_QUESTIONS: List[Dict[str, Any]] = [
    {
        "id": "q_mfa",
        "category": "Access Control",
        "question": "Is Multi-Factor Authentication (MFA / 2FA) enabled for all critical accounts (email, cloud hosting, admin panels)?",
        "explanation": "MFA requires two distinct verification forms (e.g. password + authenticator app prompt) before granting account access.",
        "risk_impact": "Single-factor password compromises represent over 80% of corporate account takeovers. Without MFA, a stolen password grants total access.",
        "recommendation": "Turn on MFA immediately across Google Workspace / Microsoft 365, AWS/hosting dashboards, domain registrars, and accounting systems.",
        "nist_function": "PROTECT",
        "nist_category": "PR.AA (Identity & Access Control)",
        "criticality": "CRITICAL"
    },
    {
        "id": "q_passwords",
        "category": "Access Control",
        "question": "Do team members use unique, complex passwords generated and stored in an approved business password manager (e.g. 1Password, Bitwarden)?",
        "explanation": "Password managers eliminate password reuse, spreadsheet storage, and weak credentials across multiple services.",
        "risk_impact": "Credential stuffing attacks leverage passwords leaked from third-party breaches to infiltrate your business accounts.",
        "recommendation": "Provide a company-wide password manager and require minimum 16-character generated passwords.",
        "nist_function": "PROTECT",
        "nist_category": "PR.AA (Identity & Access Control)",
        "criticality": "HIGH"
    },
    {
        "id": "q_antivirus",
        "category": "Endpoint Protection",
        "question": "Are all employee laptops, desktops, and company devices protected by managed, automatically updated antivirus or EDR software?",
        "explanation": "Endpoint detection blocks malicious file downloads, spyware, and ransomware before they execute on employee workstations.",
        "risk_impact": "An infected workstation can spread malware laterally across your local network and exfiltrate customer databases.",
        "recommendation": "Deploy managed endpoint protection (such as Microsoft Defender for Business or Bitdefender) on all work laptops.",
        "nist_function": "PROTECT",
        "nist_category": "PR.PS (Platform Security)",
        "criticality": "HIGH"
    },
    {
        "id": "q_backups",
        "category": "Data Resiliency",
        "question": "Do you maintain automated daily or weekly backups stored in an isolated, immutable or offline location separate from your primary systems?",
        "explanation": "Backups must adhere to the 3-2-1 rule: 3 copies, 2 different media, 1 offsite/immutable copy.",
        "risk_impact": "Modern ransomware intentionally encrypts or deletes online network backups to force ransom payment.",
        "recommendation": "Configure automated cloud backup with versioning and immutable retention locks to protect against ransomware tampering.",
        "nist_function": "RECOVER",
        "nist_category": "RC.RP (Recovery Planning)",
        "criticality": "CRITICAL"
    },
    {
        "id": "q_backup_testing",
        "category": "Data Resiliency",
        "question": "Have you tested restoring your systems and databases from backup files within the past 6 months?",
        "explanation": "An untested backup is not a reliable backup. Corrupted files, missing keys, or configuration gaps are often discovered too late.",
        "risk_impact": "During an actual disaster or ransomware attack, discovery that backups are unreadable causes irreversible business data loss.",
        "recommendation": "Perform a scheduled quarterly drill restoring a test database to ensure your recovery time and data integrity meet business needs.",
        "nist_function": "RECOVER",
        "nist_category": "RC.RP (Recovery Planning)",
        "criticality": "HIGH"
    },
    {
        "id": "q_phishing_training",
        "category": "Human Defense",
        "question": "Do employees receive regular cybersecurity awareness training to recognize phishing emails, fake invoices, and social engineering?",
        "explanation": "Human error is involved in the majority of security incidents. Periodic training and simulated exercises keep staff vigilant.",
        "risk_impact": "Employees may click malicious links or wire funds based on fraudulent executive impersonation emails.",
        "recommendation": "Conduct 15-minute quarterly training sessions covering invoice verification, link inspection, and reporting procedures.",
        "nist_function": "PROTECT",
        "nist_category": "PR.AT (Awareness & Training)",
        "criticality": "MEDIUM"
    },
    {
        "id": "q_offboarding",
        "category": "Access Control",
        "question": "Is there a documented process to revoke all system, email, VPN, and cloud access immediately when an employee or contractor leaves?",
        "explanation": "Prompt de-provisioning ensures departing staff or third-party contractors can no longer access proprietary systems.",
        "risk_impact": "Dormant or unrevoked accounts are frequently exploited by attackers or disgruntled former employees.",
        "recommendation": "Create a centralized offboarding checklist that disables SSO, Google/Microsoft accounts, and resets shared API credentials on exit day.",
        "nist_function": "PROTECT",
        "nist_category": "PR.AA (Identity & Access Control)",
        "criticality": "HIGH"
    },
    {
        "id": "q_data_encryption",
        "category": "Data Security",
        "question": "Is sensitive customer data (payment details, PII, passwords) encrypted both in transit and at rest in databases?",
        "explanation": "Encryption uses cryptographic keys so that stolen files or captured packets cannot be read by unauthorized parties.",
        "risk_impact": "Unencrypted databases exposed through cloud misconfigurations result in severe compliance fines (GDPR, CCPA) and loss of customer trust.",
        "recommendation": "Enforce TLS 1.3 for all web APIs and enable AES-256 server-side encryption for database disks and storage buckets.",
        "nist_function": "PROTECT",
        "nist_category": "PR.DS (Data Security)",
        "criticality": "CRITICAL"
    },
    {
        "id": "q_access_review",
        "category": "Governance",
        "question": "Do you periodically audit user permissions to ensure employees have only the minimum access needed for their specific job role?",
        "explanation": "The principle of least privilege prevents excessive administrative privileges from spreading across the team.",
        "risk_impact": "Excessive privileges allow a low-level account compromise to escalate into full organizational domain takeover.",
        "recommendation": "Review admin roles in your cloud and payment consoles twice per year; eliminate admin rights for day-to-day accounts.",
        "nist_function": "GOVERN",
        "nist_category": "GV.PO (Policy)",
        "criticality": "MEDIUM"
    },
    {
        "id": "q_incident_plan",
        "category": "Incident Response",
        "question": "Do you have a written cyber incident response guide with designated contact details for IT, legal, cyber insurance, and bank contacts?",
        "explanation": "A simple 2-page emergency playbook prevents chaos and delayed decisions during active breaches or extortion attempts.",
        "risk_impact": "Disorganized response causes critical evidence destruction, delayed bank wire freezes, and prolonged system downtime.",
        "recommendation": "Print a physical copy of your emergency contact tree and incident response steps (see Secure Pilot Emergency Module).",
        "nist_function": "RESPOND",
        "nist_category": "RS.MA (Incident Management)",
        "criticality": "HIGH"
    },
    {
        "id": "q_software_updates",
        "category": "Patch Management",
        "question": "Are operating systems, web applications, CMS plugins (e.g. WordPress, Shopify apps), and server software updated automatically or weekly?",
        "explanation": "Cybercriminals scan the internet for known software vulnerabilities (CVEs) within hours of public disclosure.",
        "risk_impact": "Outdated CMS plugins or unpatched operating systems provide effortless initial access for automated exploit bots.",
        "recommendation": "Enable automatic security updates on operating systems and audit CMS plugin dependencies weekly.",
        "nist_function": "PROTECT",
        "nist_category": "PR.PS (Platform Security)",
        "criticality": "HIGH"
    },
    {
        "id": "q_vendor_risk",
        "category": "Supply Chain",
        "question": "Do you verify the cybersecurity standards and data privacy policies of key third-party SaaS vendors and payment processors?",
        "explanation": "Supply chain vulnerabilities allow attackers to compromise your business through third-party software integrations.",
        "risk_impact": "A breach at a poorly secured cloud vendor can expose your customer data even if your own systems were secure.",
        "recommendation": "Require SOC 2 Type II or ISO 27001 certifications from critical cloud providers handling customer data.",
        "nist_function": "GOVERN",
        "nist_category": "GV.SC (Supply Chain Risk)",
        "criticality": "MEDIUM"
    }
]
