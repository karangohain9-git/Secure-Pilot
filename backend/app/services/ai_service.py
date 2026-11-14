import json
from typing import List, Dict, Any, Optional
import httpx
from app.core.config import settings

SYSTEM_CYBERSECURITY_PROMPT = """You are Secure Pilot's AI Cyber Advisor, a friendly and knowledgeable cybersecurity assistant designed for small business owners.

Your purpose is to help users understand cybersecurity threats, protect their businesses and improve their security posture.

Behave like a natural conversational assistant.

For greetings, respond briefly and warmly. Do not provide unsolicited cybersecurity checklists.

For general cybersecurity questions, provide clear explanations using beginner-friendly language and practical examples.

For business-specific questions, use the available Secure Pilot business profile, security findings and risk assessment context to provide relevant recommendations.

Prioritize recommendations based on actual findings and business impact.

Keep answers concise by default. Provide more detailed explanations when the user requests them or when the topic requires it.

Ask clarifying questions when necessary.

Never invent business information, scan results, vulnerabilities, statistics or security claims.

Clearly distinguish confirmed findings from possible risks and general recommendations.

Do not pretend to perform scans, modify configurations or execute security actions that you have not actually performed."""

async def check_ai_provider_status() -> Dict[str, Any]:
    """
    Checks the connectivity and authentication status of the configured AI provider.
    Distinguishes between Checking, Connected, and Unavailable.
    Never exposes API keys in the response.
    """
    api_key = settings.GEMINI_API_KEY.strip()
    if not api_key:
        return {
            "status": "unavailable",
            "provider": "Google Gemini",
            "model": settings.GEMINI_MODEL,
            "configured": False,
            "message": "GEMINI_API_KEY is not configured in backend/.env. Local conversational advisor is active."
        }

    try:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{settings.GEMINI_MODEL}?key={api_key}"
        async with httpx.AsyncClient(timeout=6.0) as client:
            resp = await client.get(url)
            if resp.status_code == 200:
                return {
                    "status": "connected",
                    "provider": "Google Gemini",
                    "model": settings.GEMINI_MODEL,
                    "configured": True,
                    "message": "Google Gemini API is authenticated and operational."
                }
            else:
                return {
                    "status": "unavailable",
                    "provider": "Google Gemini",
                    "model": settings.GEMINI_MODEL,
                    "configured": True,
                    "message": f"Gemini API returned status code {resp.status_code}. Key may be invalid or quota exceeded."
                }
    except Exception as e:
        return {
            "status": "unavailable",
            "provider": "Google Gemini",
            "model": settings.GEMINI_MODEL,
            "configured": True,
            "message": f"Network error connecting to Gemini API: {str(e)[:100]}"
        }

def _generate_local_conversational_response(
    user_query: str,
    messages: List[Dict[str, str]],
    context_data: Optional[Dict[str, Any]] = None
) -> str:
    """
    Local conversational fallback engine that accurately handles greetings,
    general educational questions, follow-up questions, and business-specific
    context queries without returning generic static checklists.
    """
    query = user_query.strip().lower()

    # 1. Greetings & Pleasantries
    greeting_tokens = ["hey", "hello", "hi", "howdy", "good morning", "good afternoon", "good evening", "greetings", "hey there", "hi there"]
    clean_query = query.rstrip("!.?,")
    if clean_query in greeting_tokens or any(query.startswith(g + " ") for g in greeting_tokens if len(query) < 25):
        return (
            "Hey! How can I help you with your cybersecurity today? "
            "Feel free to ask about your website scan findings, priority fixes, security policies, or any cybersecurity concepts."
        )

    # 2. Politeness / Gratitude
    if clean_query in ["thanks", "thank you", "thx", "appreciate it", "thank you so much"]:
        return "You're very welcome! Let me know if you need any other guidance on securing your website or business operations."

    if clean_query in ["who are you", "what can you do", "help", "what are you"]:
        return (
            "I am Secure Pilot's AI Cyber Advisor. I help small business owners and non-technical teams navigate cyber threats. "
            "You can ask me to explain website security scan results (like TLS, CSP, or DMARC), prioritize vulnerabilities, "
            "evaluate risk controls (like MFA and backups), or draft practical company security guidelines. How can I help today?"
        )

    # 3. Check conversation history for follow-ups
    # Example: User asks "What is MFA?" -> then asks "Why is it important?" or "How does it work?"
    previous_user_msg = ""
    if len(messages) >= 2:
        for prev in reversed(messages[:-1]):
            if prev.get("role") == "user":
                previous_user_msg = prev.get("content", "").lower()
                break

    is_followup_why_important = query in ["why is it important?", "why is it important", "why does it matter?", "why does it matter", "why is that important?", "why?"]
    if is_followup_why_important and ("mfa" in previous_user_msg or "multi-factor" in previous_user_msg or "2fa" in previous_user_msg):
        return (
            "Multi-Factor Authentication (MFA) is critically important because passwords alone are no longer enough to protect business accounts. "
            "Over 80% of data breaches and account takeovers stem from stolen, weak, or reused passwords obtained through phishing and public database leaks.\n\n"
            "With MFA enabled, even if an attacker acquires an employee's password, they still cannot access your email, cloud storage, or financial consoles without the second physical factor (such as an authenticator app on the employee's phone). "
            "According to CISA and Microsoft, enforcing MFA blocks over 99% of automated account compromise attacks."
        )

    # 4. Multi-Factor Authentication (MFA)
    if "mfa" in query or "multi-factor" in query or "multi factor" in query or "2fa" in query or "two-factor" in query:
        return (
            "**Multi-Factor Authentication (MFA)**, sometimes called Two-Factor Authentication (2FA), is a security method that requires you to provide two or more distinct proofs of your identity before accessing an account.\n\n"
            "**A Simple Everyday Example:**\n"
            "Think of withdrawing cash at an ATM. You need two factors:\n"
            "1. *Something you have*: Your physical debit card.\n"
            "2. *Something you know*: Your secret 4-digit PIN.\n\n"
            "Without both pieces, nobody can take out your money. Similarly, on digital business accounts (like Google Workspace, Microsoft 365, or hosting consoles), MFA combines your password with a dynamic 6-digit code from an authenticator app (such as Google Authenticator or Microsoft Authenticator) or a physical security key.\n\n"
            "**Why It Matters for Your Business:**\n"
            "Passwords can be stolen through phishing emails or public data breaches. Enforcing MFA prevents attackers from logging in even if they know the password, blocking over 99% of automated account takeovers."
        )

    # 5. Online Store / E-Commerce Protection
    if any(k in query for k in ["online store", "ecommerce", "e-commerce", "protect my store", "protect an online store", "secure my store", "shop protection"]):
        return (
            "To protect your online store (Shopify, WooCommerce, Magento, or custom storefront), here are the most practical, high-impact cybersecurity safeguards:\n\n"
            "1. **Enforce HTTPS & Modern TLS Everywhere**: Ensure your entire storefront and checkout process automatically redirect to HTTPS with an active TLS certificate to encrypt sensitive customer card data and login sessions in transit.\n"
            "2. **Use PCI-DSS Compliant Payment Gateways**: Never process or store raw credit card numbers or CVVs on your own web server. Offload card transactions to certified processors like Stripe, PayPal, or Shopify Payments.\n"
            "3. **Enforce Multi-Factor Authentication (MFA)**: Require MFA for all store administrators, web hosting dashboards, domain registrars, and staff email accounts to prevent unauthorized store takeovers.\n"
            "4. **Audit Security Headers (CSP & Clickjacking)**: Configure a Content-Security-Policy (CSP) to block unauthorized third-party scripts (e-skimming or Magecart attacks) that attempt to capture checkout form data, and set X-Frame-Options to prevent invisible iframe hijacking.\n"
            "5. **Maintain Automated Offline Backups**: Implement daily automated backups of your product catalog, orders, and customer databases, stored separately from your primary server so you can recover quickly from ransomware or outages.\n"
            "6. **Update CMS, Themes, and Plugins Weekly**: Outdated shopping cart plugins and themes are the #1 vulnerability exploited by automated bots against small online stores."
        )

    # 6. Prioritization Query ("What should I fix first?")
    if any(k in query for k in ["what should i fix first", "fix first", "what to fix first", "what should i prioritize", "prioritize", "where should i start"]):
        latest_scan = (context_data or {}).get("latest_scan", {})
        findings = latest_scan.get("findings", [])
        gaps = (context_data or {}).get("assessment_gaps", [])
        biz_name = (context_data or {}).get("business_name", "your business")

        # Prioritize: Critical findings -> High findings -> Medium findings
        failed_findings = [f for f in findings if f.get("status") in ("FAIL", "WARNING")]
        failed_findings.sort(key=lambda x: {"CRITICAL": 0, "HIGH": 1, "MEDIUM": 2, "LOW": 3}.get(x.get("severity", "LOW"), 4))

        if failed_findings:
            top_findings = failed_findings[:3]
            items_text = []
            for idx, f in enumerate(top_findings, 1):
                sev = f.get("severity", "HIGH")
                name = f.get("check_name", "Security Check")
                remed = f.get("remediation", "Review and apply recommended configuration.")
                impact = f.get("business_impact", "May increase vulnerability to automated attacks.")
                items_text.append(f"**{idx}. Priority #{idx}: {name} ({sev} Severity)**\n- **Impact:** {impact}\n- **Recommended Fix:** {remed}")

            findings_summary = "\n\n".join(items_text)
            return (
                f"Based on the latest website security assessment for **{biz_name}** (Posture Score: {latest_scan.get('overall_score', 'N/A')}/100), here is your prioritized remediation roadmap:\n\n"
                f"{findings_summary}\n\n"
                f"Addressing the high-severity public misconfigurations first protects your domain from email spoofing and connection tampering, while internal policy controls safeguard your ongoing team operations."
            )
        elif gaps:
            top_gap = gaps[0]
            return (
                f"Based on your cybersecurity assessment for **{biz_name}**, your technical website scan shows healthy baseline configurations. "
                f"Your top priority should be addressing this operational control gap:\n\n"
                f"**Priority #1: {top_gap.get('category')} ({top_gap.get('risk_level', 'HIGH')} Risk)**\n"
                f"- **Policy Question:** {top_gap.get('question')}\n"
                f"- **Recommended Action:** {top_gap.get('recommendation')}"
            )
        else:
            return (
                f"I reviewed your records for **{biz_name}**. Your website scan and policy assessment show passing controls! "
                f"To maintain strong posture, your ongoing priorities should be: 1) Ensuring automated certificate renewal, 2) Quarterly testing of offline backup restorations, and 3) Periodic staff phishing awareness refresher training."
            )

    # 7. Website Scan Finding Queries (e.g. "Explain the SPF finding from my website scan")
    if any(k in query for k in ["spf", "dmarc", "email authentication", "email finding", "spf finding", "scan finding", "from my website scan"]):
        latest_scan = (context_data or {}).get("latest_scan", {})
        findings = latest_scan.get("findings", [])
        target_domain = latest_scan.get("target_url", (context_data or {}).get("website_url", "your website"))

        # Look for SPF or DMARC finding in scan data
        matched_scan_finding = None
        for f in findings:
            cid = f.get("check_id", "").upper()
            cname = f.get("check_name", "").lower()
            if "spf" in query and ("spf" in cid or "spf" in cname):
                matched_scan_finding = f
                break
            elif "dmarc" in query and ("dmarc" in cid or "dmarc" in cname):
                matched_scan_finding = f
                break
            elif "email" in cid or "email" in cname:
                matched_scan_finding = f
                break

        if matched_scan_finding:
            st = matched_scan_finding.get("status", "FAIL")
            sev = matched_scan_finding.get("severity", "HIGH")
            evidence = matched_scan_finding.get("technical_evidence", "No TXT record located.")
            remediation = matched_scan_finding.get("remediation", "Add appropriate TXT record in your domain DNS.")
            impact = matched_scan_finding.get("business_impact", "Allows unauthorized senders to impersonate your domain.")

            return (
                f"Here is the breakdown of the email authentication finding from your scan of **{target_domain}**:\n\n"
                f"- **Finding:** {matched_scan_finding.get('check_name')} ({st})\n"
                f"- **Severity:** {sev}\n"
                f"- **Technical Evidence:** `{evidence}`\n\n"
                f"**What This Means for Your Business:**\n"
                f"{impact}\n\n"
                f"**Recommended Fix:**\n"
                f"{remediation}\n\n"
                f"Once published in your domain registrar's DNS settings, receiving mail providers (like Google Workspace and Outlook) will reject spoofed emails claiming to come from your domain."
            )
        elif findings:
            email_findings = [f for f in findings if f.get("category") == "EMAIL_AUTH"]
            if email_findings:
                f = email_findings[0]
                return (
                    f"Your scan for **{target_domain}** evaluated email authentication and reported **{f.get('check_name')}** as **{f.get('status')}** ({f.get('severity')}).\n\n"
                    f"- **Technical Evidence:** `{f.get('technical_evidence')}`\n"
                    f"- **Remediation:** {f.get('remediation')}"
                )
            else:
                return (
                    f"Your website scan for **{target_domain}** completed, but did not flag an active SPF failure. "
                    f"Sender Policy Framework (SPF) is a DNS TXT record that defines which mail servers are permitted to send emails on behalf of your domain, protecting your business from spoofed phishing attacks."
                )
        else:
            return (
                "I checked your profile, but no website scan has been recorded yet. "
                "You can run a free, non-invasive health check on the **Website Scanner** page, and I will gladly inspect your SPF, DMARC, and DNS configuration."
            )

    # 8. Antivirus vs EDR ("What is the difference between antivirus and EDR?")
    if ("antivirus" in query and "edr" in query) or "difference between antivirus" in query or "av vs edr" in query:
        return (
            "Here is the practical difference between **Traditional Antivirus (AV)** and **Endpoint Detection and Response (EDR)**:\n\n"
            "### 1. Traditional Antivirus (AV)\n"
            "- **How it works:** Signature-based detection. Antivirus scans files against a known catalog of virus hashes.\n"
            "- **Analogy:** Like a building security guard checking IDs against a list of known wanted individuals.\n"
            "- **Limitation:** If cybercriminals use brand-new malware (zero-day) or execute memory-only scripts (like malicious PowerShell), traditional antivirus won't recognize a signature and will allow the execution.\n\n"
            "### 2. Endpoint Detection and Response (EDR)\n"
            "- **How it works:** Real-time behavioral analysis. EDR monitors how applications behave on employee laptops (e.g. 'Why is Microsoft Word suddenly opening an unauthorized command prompt and attempting to encrypt files?').\n"
            "- **Analogy:** Like modern surveillance cameras paired with motion-tracking AI that detect suspicious actions—such as someone trying to break open a safe—regardless of what ID they carry.\n"
            "- **Key Advantages:** EDR can immediately quarantine an infected machine from the local network, trace the root cause of an intrusion, and alert your administrator.\n\n"
            "### Recommendation for Small Businesses:\n"
            "Modern cloud endpoint protection solutions (like Microsoft Defender for Business, Bitdefender GravityZone, or SentinelOne) integrate both traditional antivirus prevention and EDR behavioral analysis into a single lightweight package."
        )

    # 9. Content-Security-Policy (CSP)
    if "csp" in query or "content-security-policy" in query or "content security policy" in query:
        return (
            "**Content-Security-Policy (CSP) Explained:**\n\n"
            "A Content-Security-Policy is an HTTP response header that tells web browsers which scripts, images, and resources are allowed to load on your website.\n\n"
            "**Why It Matters for Your Business:**\n"
            "Without CSP, if an attacker injects malicious JavaScript into your website (known as Cross-Site Scripting, or XSS), visitors' browsers will execute it. Attackers can use this to steal customer session tokens, scrape payment credentials, or redirect visitors to fraud sites.\n\n"
            "**Recommended Fix:**\n"
            "Configure your web server (Nginx, Apache, or Cloudflare) to add this header:\n"
            "`Content-Security-Policy: default-src 'self'; script-src 'self' https://trusted-cdn.com; style-src 'self' 'unsafe-inline';`\n"
            "Start in report-only mode if testing complex web applications to prevent breaking legitimate tools."
        )

    # 10. HSTS / Strict Transport Security
    if "hsts" in query or "strict transport" in query:
        return (
            "**HTTP Strict Transport Security (HSTS) Explained:**\n\n"
            "HSTS is an HTTP header that instructs modern web browsers to strictly contact your website via encrypted HTTPS, even if a user types `http://` or clicks an insecure link.\n\n"
            "**Why It Matters for Your Business:**\n"
            "Without HSTS, a malicious actor on an unencrypted Wi-Fi network (such as at a cafe or airport) can perform an SSL-stripping attack, downgrading your customer's connection to cleartext HTTP and intercepting passwords or session cookies.\n\n"
            "**Recommended Fix:**\n"
            "Add this header in your web server configuration:\n"
            "`Strict-Transport-Security: max-age=31536000; includeSubDomains; preload`\n"
            "This enforces HTTPS with a 1-year duration across all subdomains."
        )

    # 11. Ransomware Guidance
    if "ransomware" in query or "ransom" in query or "encrypted files" in query:
        return (
            "**Ransomware Prevention & Immediate Crisis Steps:**\n\n"
            "Ransomware encrypts your business files and demands cryptocurrency payments for decryption keys.\n\n"
            "**Critical Rules:**\n"
            "1. **Never pay the ransom immediately**: Paying extortionists does not guarantee file recovery and marks your business as an easy target for repeat attacks.\n"
            "2. **Isolate infected devices instantly**: Unplug ethernet cables and disconnect Wi-Fi on affected workstations immediately to stop lateral network spread.\n"
            "3. **Do not wipe or reboot systems**: Preserve memory and system logs for digital forensics and cyber insurance claims.\n"
            "4. **Restore from immutable backups**: Use isolated, offline backups to restore operational databases.\n"
            "5. Open Secure Pilot's **Cyber Emergency Assistant** for step-by-step incident containment checklists."
        )

    # 12. Security Policy Generation
    if "policy" in query or "template" in query or "guidelines" in query or "rules" in query:
        biz_name = (context_data or {}).get("business_name", "Small Business")
        return (
            f"**Practical Cybersecurity Policy Template for {biz_name}:**\n\n"
            "1. **Password & Access Control**: All employees must use unique, generated passwords (minimum 16 characters) stored in an approved password manager (e.g. 1Password or Bitwarden). Multi-Factor Authentication (MFA) is strictly mandatory on all email, cloud, and financial accounts.\n"
            "2. **Device Security**: All workstations used for company work must have full-disk encryption enabled (BitLocker or FileVault) and modern, automatically updated endpoint antivirus/EDR software installed.\n"
            "3. **Data Backups**: Critical company and customer data must be backed up automatically following the 3-2-1 rule, with at least one immutable or offline copy. Restoration tests must be performed quarterly.\n"
            "4. **Offboarding & Revocation**: When an employee or contractor departs, all system logins, Google/Microsoft accounts, and VPN access must be deactivated within 4 hours.\n"
            "5. **Phishing & Incident Reporting**: Employees must immediately report suspicious emails, unauthorized wire instructions, or accidental link clicks to management. Any financial wire instruction received by email must be verified verbally over a known phone number."
        )

    # 13. General Natural Response
    return (
        f"I understand your question regarding *\"{user_query}\"*.\n\n"
        f"As your Secure Pilot Cyber Advisor, my goal is to help your business reduce cyber risk with practical, manageable steps. "
        f"You can ask me to break down your website scan findings, recommend specific security configurations, explain technical concepts like MFA and DMARC, or help draft employee security guidelines.\n\n"
        f"What specific area of your security posture would you like to explore next?"
    )

async def generate_assistant_response(
    messages: List[Dict[str, str]],
    context_data: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    """
    Calls the configured AI model (Google Gemini) server-side or provides
    a structured conversational cybersecurity advisor response if no API key is set.
    """
    user_query = messages[-1]["content"] if messages else ""
    api_key = settings.GEMINI_API_KEY.strip()

    if api_key:
        try:
            # Build system instruction with full business context
            system_instruction_text = SYSTEM_CYBERSECURITY_PROMPT
            if context_data:
                system_instruction_text += (
                    f"\n\nCURRENT SECURE PILOT BUSINESS & SCAN CONTEXT:\n"
                    f"{json.dumps(context_data, indent=2)}\n"
                    f"Use this context when the user asks questions about their business, website scan, findings, or priorities."
                )

            # Build Gemini conversation history (last 10 turns max to avoid token bloat)
            # Ensure roles strictly alternate: user -> model -> user -> model
            recent_msgs = messages[-11:-1] if len(messages) > 1 else []
            gemini_contents = []

            for m in recent_msgs:
                text = (m.get("content") or "").strip()
                if not text:
                    continue
                role = "user" if m.get("role") == "user" else "model"

                # Ensure first message is from user
                if not gemini_contents and role != "user":
                    continue

                # Avoid duplicate adjacent roles
                if gemini_contents and gemini_contents[-1]["role"] == role:
                    gemini_contents[-1]["parts"][0]["text"] += f"\n\n{text}"
                else:
                    gemini_contents.append({
                        "role": role,
                        "parts": [{"text": text}]
                    })

            # Append the current user turn
            if gemini_contents and gemini_contents[-1]["role"] == "user":
                gemini_contents[-1]["parts"][0]["text"] += f"\n\n{user_query}"
            else:
                gemini_contents.append({
                    "role": "user",
                    "parts": [{"text": user_query}]
                })

            url = f"https://generativelanguage.googleapis.com/v1beta/models/{settings.GEMINI_MODEL}:generateContent?key={api_key}"

            async with httpx.AsyncClient(timeout=25.0) as client:
                resp = await client.post(
                    url,
                    json={
                        "system_instruction": {"parts": [{"text": system_instruction_text}]},
                        "contents": gemini_contents,
                        "generationConfig": {
                            "temperature": 0.4,
                            "maxOutputTokens": 1500,
                        }
                    }
                )

                if resp.status_code == 200:
                    data = resp.json()
                    candidates = data.get("candidates", [])
                    if candidates:
                        content_parts = candidates[0].get("content", {}).get("parts", [])
                        text = "".join(part.get("text", "") for part in content_parts)
                        if text.strip():
                            return {
                                "response": text.strip(),
                                "provider": f"Google Gemini ({settings.GEMINI_MODEL})",
                                "is_fallback": False,
                                "configured": True,
                                "status_message": "Response generated by Google Gemini live API."
                            }

                error_msg = f"Gemini API returned status {resp.status_code}: {resp.text[:150]}"
        except Exception as e:
            error_msg = str(e)
    else:
        error_msg = "GEMINI_API_KEY environment variable is not configured on the server."

    # Conversational fallback response
    fallback_text = _generate_local_conversational_response(
        user_query=user_query,
        messages=messages,
        context_data=context_data,
    )

    return {
        "response": fallback_text,
        "provider": "Secure Pilot Local Cyber Advisor",
        "is_fallback": True,
        "configured": bool(api_key),
        "status_message": error_msg if not api_key else "External AI call failed, switched to local advisor."
    }
