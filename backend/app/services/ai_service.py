import json
from typing import List, Dict, Any, Optional
import httpx
from app.core.config import settings

SYSTEM_CYBERSECURITY_PROMPT = """You are Secure Pilot's AI Cybersecurity Advisor, an expert cybersecurity specialist dedicated to helping small business owners, non-technical founders, and IT administrators understand and resolve cyber threats.

CORE PRINCIPLES:
1. Explain cybersecurity in clear, accessible language without patronizing jargon.
2. Ground all explanations in practical, realistic business risks (financial loss, customer trust, operational downtime).
3. Provide step-by-step actionable remediation advice.
4. Align recommendations with NIST CSF 2.0 (Govern, Identify, Protect, Detect, Respond, Recover) where relevant.
5. Emphasize that Secure Pilot assists with management and posture improvement, and does not replace antivirus, firewalls, or emergency response professionals.
6. When discussing website security scan findings, use the provided technical scan data accurately; NEVER hallucinate security findings or claim something is secure without verification.
7. Support multilingual explanations: default to English, but if the user asks in Hindi or Assamese, respond accurately in that language with clear cybersecurity terminology.
"""

# High-quality contextual fallback responses when GEMINI_API_KEY is not yet configured
KNOWLEDGE_BASE_FALLBACKS = {
    "csp": (
        "**Content-Security-Policy (CSP) Explained:**\n\n"
        "A Content-Security-Policy is an HTTP response header that tells web browsers which scripts, images, and resources are allowed to load on your website.\n\n"
        "**Why it matters to your business:**\n"
        "Without CSP, if an attacker injects malicious JavaScript into your site (known as Cross-Site Scripting, or XSS), visitors' browsers will run it. This can allow criminals to steal customer session tokens, credit card numbers, or redirect visitors to phishing sites.\n\n"
        "**Recommended Remediation:**\n"
        "1. Start in report-only mode: `Content-Security-Policy-Report-Only: default-src 'self'; script-src 'self' https://trusted-cdn.com`\n"
        "2. Review reports for 7 days to ensure legitimate analytics or payment widgets are whitelisted.\n"
        "3. Enforce the policy: `Content-Security-Policy: default-src 'self'; img-src 'self' data:; script-src 'self'`\n"
        "4. Align with **NIST CSF 2.0 Protect (PR.PT - Platform Security)**."
    ),
    "hsts": (
        "**HTTP Strict Transport Security (HSTS) Explained:**\n\n"
        "HSTS is an HTTP header that instructs browsers to NEVER communicate with your website over unencrypted HTTP, even if a user types `http://` or clicks an insecure link.\n\n"
        "**Why it matters to your business:**\n"
        "Without HSTS, an attacker on a public Wi-Fi network (coffee shop, airport) can downgrade your customer's connection from HTTPS to HTTP (an SSL-stripping attack) and read their passwords or form submissions in plain text.\n\n"
        "**Recommended Remediation:**\n"
        "Add this header in your web server (Nginx/Apache/Cloudflare):\n"
        "`Strict-Transport-Security: max-age=31536000; includeSubDomains; preload`\n"
        "Aligns with **NIST CSF 2.0 Protect (PR.DS - Data Security)**."
    ),
    "mfa": (
        "**Multi-Factor Authentication (MFA / 2FA) Guidance:**\n\n"
        "MFA requires two independent credentials before allowing access to an account (e.g., something you know like a password, plus something you have like an authenticator code on your smartphone).\n\n"
        "**Why it matters to your business:**\n"
        "According to Microsoft and CISA, enabling MFA blocks over 99% of automated credential stuffing and password-spraying attacks. If an employee uses an easy-to-guess password or falls for a credential phishing email, MFA stops the attacker from logging in.\n\n"
        "**Action Plan:**\n"
        "1. Prioritize critical entry points: Google Workspace / Microsoft 365, cloud hosting (AWS, Azure, DigitalOcean), domain registrars, and accounting software (QuickBooks, Xero).\n"
        "2. Prefer Authenticator Apps (Google Authenticator, Microsoft Authenticator) or hardware security keys (YubiKeys) over SMS text codes.\n"
        "3. Aligns with **NIST CSF 2.0 Protect (PR.AA - Identity & Access Control)**."
    ),
    "dmarc": (
        "**DMARC and Email Authentication Explained:**\n\n"
        "DMARC (Domain-based Message Authentication, Reporting, and Conformance) tells email receivers (like Gmail, Outlook, Yahoo) how to handle incoming emails that claim to come from your domain but fail SPF or DKIM checks.\n\n"
        "**Why it matters to your business:**\n"
        "Without DMARC enforcement (`p=quarantine` or `p=reject`), scammers can send emails that appear identically as `ceo@yourcompany.com` to your accounting team or customers, directing them to wire funds to fraudulent bank accounts.\n\n"
        "**Recommended Remediation:**\n"
        "1. Ensure SPF and DKIM are configured in DNS.\n"
        "2. Add DMARC TXT record: `_dmarc.yourdomain.com TXT \"v=DMARC1; p=quarantine; pct=100; rua=mailto:dmarc@yourdomain.com\"`\n"
        "3. Monitor report logs to ensure legitimate email marketing tools are authenticated.\n"
        "4. Aligns with **NIST CSF 2.0 Protect (PR.PT - Platform Security)**."
    ),
    "ransomware": (
        "**Ransomware Prevention & Immediate Steps:**\n\n"
        "Ransomware encrypts your business files and demands a cryptocurrency payment for the decryption key.\n\n"
        "**Critical Advice:**\n"
        "1. **Never pay the ransom immediately**: Paying does not guarantee file recovery and marks your business as an easy target for repeat extortion.\n"
        "2. **Isolate immediately**: Disconnect the affected computer or server from Wi-Fi and ethernet right away to stop lateral spread.\n"
        "3. **Preserve evidence**: Do not wipe or restart machines before speaking with incident response professionals.\n"
        "4. **Restore from offline backups**: Use your immutable/offline backups to restore operations.\n"
        "5. Check Secure Pilot's **Cyber Emergency Assistant** for step-by-step containment checklists."
    ),
    "policy": (
        "**Basic Small Business Cybersecurity Policy Template:**\n\n"
        "**1. Password & Access Policy:** All company accounts must use a minimum 16-character generated password stored in an approved password manager. Multi-factor authentication (MFA) is strictly mandatory on all accounts.\n"
        "**2. Device Security Policy:** All employee laptops used for business must have full-disk encryption enabled (BitLocker / FileVault) and updated antivirus software.\n"
        "**3. Data Protection & Backups:** Customer data must only be stored in authorized cloud environments. Automated backups run weekly and are tested every quarter.\n"
        "**4. Offboarding Policy:** When an employee or contractor departs, all access permissions, email accounts, and remote logins must be deactivated within 4 hours.\n"
        "**5. Incident Protocol:** Any suspected unauthorized access or phishing link click must be reported immediately to management."
    )
}

async def generate_assistant_response(
    messages: List[Dict[str, str]],
    context_data: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    """
    Calls the configured AI model (Gemini API) server-side or provides
    a structured domain expert fallback if no API key is set.
    """
    user_query = messages[-1]["content"] if messages else ""
    user_query_lower = user_query.lower()

    # Check if Gemini API key is configured
    api_key = settings.GEMINI_API_KEY.strip()
    
    if api_key:
        try:
            # Build conversation payload for Gemini API
            # Formulate prompt with context
            context_snippet = ""
            if context_data:
                context_snippet = f"\n\nCURRENT BUSINESS & SCAN CONTEXT:\n{json.dumps(context_data, indent=2)}\n"

            gemini_contents = []
            for m in messages[:-1]:
                role = "user" if m.get("role") == "user" else "model"
                gemini_contents.append({
                    "role": role,
                    "parts": [{"text": m.get("content", "")}]
                })

            gemini_contents.append({
                "role": "user",
                "parts": [{"text": f"{user_query}\n{context_snippet}"}]
            })

            url = f"https://generativelanguage.googleapis.com/v1beta/models/{settings.GEMINI_MODEL}:generateContent?key={api_key}"
            
            async with httpx.AsyncClient(timeout=25.0) as client:
                resp = client.post(
                    url,
                    json={
                        "system_instruction": {"parts": [{"text": SYSTEM_CYBERSECURITY_PROMPT}]},
                        "contents": gemini_contents,
                        "generationConfig": {
                            "temperature": 0.3,
                            "maxOutputTokens": 1200,
                        }
                    }
                )
                
                if resp.status_code == 200:
                    data = resp.json()
                    candidates = data.get("candidates", [])
                    if candidates:
                        text = candidates[0].get("content", {}).get("parts", [{}])[0].get("text", "")
                        return {
                            "response": text,
                            "provider": "Gemini Live API",
                            "is_fallback": False,
                            "configured": True,
                        }
                
                # If API returned an error (e.g. invalid key or rate limit)
                error_msg = f"Gemini API returned status {resp.status_code}: {resp.text[:150]}"
        except Exception as e:
            error_msg = str(e)
    else:
        error_msg = "GEMINI_API_KEY environment variable is not configured on the server."

    # Controlled domain expert fallback
    matched_key = None
    for kw in ["csp", "content-security-policy", "content security"]:
        if kw in user_query_lower:
            matched_key = "csp"
            break
    if not matched_key:
        for kw in ["hsts", "strict transport", "https redirect"]:
            if kw in user_query_lower:
                matched_key = "hsts"
                break
    if not matched_key:
        for kw in ["mfa", "2fa", "two-factor", "multi-factor", "authenticator"]:
            if kw in user_query_lower:
                matched_key = "mfa"
                break
    if not matched_key:
        for kw in ["dmarc", "spf", "dkim", "email spoof"]:
            if kw in user_query_lower:
                matched_key = "dmarc"
                break
    if not matched_key:
        for kw in ["ransomware", "encrypt", "ransom"]:
            if kw in user_query_lower:
                matched_key = "ransomware"
                break
    if not matched_key:
        for kw in ["policy", "guidelines", "template", "rule"]:
            if kw in user_query_lower:
                matched_key = "policy"
                break

    if matched_key and matched_key in KNOWLEDGE_BASE_FALLBACKS:
        fallback_text = KNOWLEDGE_BASE_FALLBACKS[matched_key]
    else:
        # Default smart cybersecurity assistant guidance
        fallback_text = (
            f"**Secure Pilot Cybersecurity Advisor**\n\n"
            f"Thank you for your question: *\"{user_query}\"*\n\n"
            f"**Key Cybersecurity Best Practices for SMBs:**\n"
            f"1. **Enforce Multi-Factor Authentication (MFA)** across all administrative logins and email accounts to prevent 99% of automated credential theft.\n"
            f"2. **Implement Regular Backups** following the 3-2-1 rule (at least one copy kept offline or immutable against ransomware).\n"
            f"3. **Harden Your Public Domain** by ensuring HTTPS redirection, Strict-Transport-Security (HSTS), Content-Security-Policy (CSP), and SPF/DMARC email records are active.\n"
            f"4. **Train Your Team** to identify phishing emails and verify unusual financial wire requests out-of-band via phone.\n\n"
            f"*(Note: Live external AI generation requires setting `GEMINI_API_KEY` in `backend/.env`. The application is currently providing curated cybersecurity domain responses.)*"
        )

    return {
        "response": fallback_text,
        "provider": "Secure Pilot Curated Expert System (Offline Mode)",
        "is_fallback": True,
        "configured": bool(api_key),
        "status_message": error_msg if not api_key else "External AI call failed, switched to curated expert advice."
    }
