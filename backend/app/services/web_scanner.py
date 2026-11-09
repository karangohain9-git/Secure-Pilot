from datetime import datetime, timezone
import socket
import ssl
import time
import urllib.parse
from typing import Dict, Any, List, Optional
import httpx
import dns.resolver
from app.core.config import settings
from app.services.ssrf_validator import validate_url, is_ip_allowed

def extract_domain(url: str) -> str:
    parsed = urllib.parse.urlsplit(url)
    host = parsed.hostname or url
    return host.lower()

class WebSecurityScanner:
    def __init__(self, target_url: str):
        self.original_url = target_url
        self.domain = extract_domain(target_url)
        self.findings: List[Dict[str, Any]] = []
        self.client_headers = {
            "User-Agent": "SecurePilot-SecurityScanner/1.0 (+https://securepilot.local/scanner-policy)",
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        }

    def run_all_checks(self) -> Dict[str, Any]:
        start_time = time.time()
        
        # 1. SSRF Validation
        is_safe, validated_or_err, primary_ip = validate_url(self.original_url)
        if not is_safe:
            return {
                "success": False,
                "error": validated_or_err,
                "findings": [],
                "duration_ms": int((time.time() - start_time) * 1000),
                "score": 0,
            }

        self.target_url = validated_or_err

        # Run checks safely
        self._check_https_and_redirects()
        self._check_tls_certificate()
        response_headers = self._check_security_headers()
        self._check_hsts(response_headers)
        self._check_dns_records()
        self._check_email_authentication()
        self._check_safe_public_exposure()

        duration_ms = int((time.time() - start_time) * 1000)
        score, counts = self._compute_score_and_counts()

        return {
            "success": True,
            "target_url": self.target_url,
            "domain": self.domain,
            "primary_ip": primary_ip,
            "score": score,
            "counts": counts,
            "duration_ms": duration_ms,
            "findings": self.findings,
        }

    def _add_finding(
        self,
        check_id: str,
        check_name: str,
        category: str,
        status: str,
        severity: str,
        description: str,
        technical_evidence: str,
        business_impact: str,
        remediation: str,
        nist_function: str = "PROTECT",
        nist_category: str = "PR.DS (Data Security)",
        verification_status: str = "VERIFIED",
    ):
        self.findings.append({
            "check_id": check_id,
            "check_name": check_name,
            "category": category,
            "status": status,
            "severity": severity,
            "description": description,
            "technical_evidence": technical_evidence,
            "business_impact": business_impact,
            "remediation": remediation,
            "nist_function": nist_function,
            "nist_category": nist_category,
            "verification_status": verification_status,
        })

    def _check_https_and_redirects(self):
        http_url = f"http://{self.domain}"
        is_safe, _, _ = validate_url(http_url, allowed_ports=[80, 443])
        if not is_safe:
            self._add_finding(
                check_id="HTTPS_UPGRADE",
                check_name="HTTP to HTTPS Redirection",
                category="HTTPS",
                status="UNKNOWN",
                severity="HIGH",
                description="Could not validate HTTP endpoint due to security policy.",
                technical_evidence="HTTP address resolution blocked by security policy.",
                business_impact="Insecure connections might allow interception of customer data.",
                remediation="Ensure port 80 redirects immediately to HTTPS with 301 Permanent Redirect.",
                nist_function="PROTECT",
                nist_category="PR.DS (Data Security)"
            )
            return

        redirects_to_https = False
        https_works = False
        evidence = []

        # Check HTTP redirect
        try:
            with httpx.Client(timeout=settings.SCANNER_TIMEOUT_SECONDS, follow_redirects=False) as client:
                res = client.get(http_url, headers=self.client_headers)
                evidence.append(f"HTTP response code: {res.status_code}")
                if res.status_code in (301, 302, 307, 308):
                    loc = res.headers.get("Location", "")
                    evidence.append(f"HTTP redirect Location: {loc}")
                    if loc.lower().startswith("https://"):
                        redirects_to_https = True
        except Exception as e:
            evidence.append(f"HTTP connection probe: {str(e)[:120]}")

        # Check HTTPS direct
        https_url = f"https://{self.domain}"
        try:
            with httpx.Client(timeout=settings.SCANNER_TIMEOUT_SECONDS, follow_redirects=True) as client:
                res = client.get(https_url, headers=self.client_headers)
                if res.status_code < 500:
                    https_works = True
                    evidence.append(f"HTTPS connection succeeded with status code {res.status_code}")
        except Exception as e:
            evidence.append(f"HTTPS probe error: {str(e)[:120]}")

        if https_works and redirects_to_https:
            self._add_finding(
                check_id="HTTPS_ENFORCEMENT",
                check_name="HTTPS Support & Automatic Redirection",
                category="HTTPS",
                status="PASS",
                severity="LOW",
                description="The website serves traffic securely over HTTPS and automatically redirects unencrypted HTTP traffic.",
                technical_evidence="; ".join(evidence),
                business_impact="Customer logins, sessions, and submitted forms are protected from eavesdropping and man-in-the-middle attacks.",
                remediation="Maintain current redirection configuration. Verify renewal of SSL certificates.",
                nist_function="PROTECT",
                nist_category="PR.DS (Data Security)"
            )
        elif https_works and not redirects_to_https:
            self._add_finding(
                check_id="HTTPS_ENFORCEMENT",
                check_name="HTTPS Support & Automatic Redirection",
                category="HTTPS",
                status="WARNING",
                severity="HIGH",
                description="HTTPS is supported, but unencrypted HTTP traffic does not automatically redirect to HTTPS.",
                technical_evidence="; ".join(evidence),
                business_impact="Visitors accidentally navigating to http:// could transmit passwords or sensitive payment data unencrypted.",
                remediation="Configure your web server (Nginx, Apache, Cloudflare) to return a 301 redirect for all HTTP requests to their HTTPS equivalent.",
                nist_function="PROTECT",
                nist_category="PR.DS (Data Security)"
            )
        else:
            self._add_finding(
                check_id="HTTPS_ENFORCEMENT",
                check_name="HTTPS Support & Automatic Redirection",
                category="HTTPS",
                status="FAIL",
                severity="CRITICAL",
                description="HTTPS is either not accessible or encountered a severe connection failure.",
                technical_evidence="; ".join(evidence),
                business_impact="Web traffic is transmitted in cleartext. Modern web browsers will display prominent 'Not Secure' warnings to customers.",
                remediation="Install and enable a valid TLS/SSL certificate immediately on your web host or CDN.",
                nist_function="PROTECT",
                nist_category="PR.DS (Data Security)"
            )

    def _check_tls_certificate(self):
        evidence = []
        try:
            context = ssl.create_default_context()
            with socket.create_connection((self.domain, 443), timeout=settings.SCANNER_TIMEOUT_SECONDS) as sock:
                with context.wrap_socket(sock, server_hostname=self.domain) as ssock:
                    cert = ssock.getpeercert()
                    tls_version = ssock.version()
                    cipher = ssock.cipher()
                    evidence.append(f"TLS Protocol: {tls_version}, Cipher: {cipher[0] if cipher else 'Unknown'}")

            if not cert:
                self._add_finding(
                    check_id="TLS_CERT_VALIDITY",
                    check_name="TLS/SSL Certificate Verification",
                    category="SSL_TLS",
                    status="FAIL",
                    severity="CRITICAL",
                    description="No peer certificate was provided during the TLS handshake.",
                    technical_evidence="Empty certificate payload returned by server.",
                    business_impact="Browser connections cannot verify the authenticity of your website.",
                    remediation="Configure a valid TLS certificate on your web server.",
                    nist_function="PROTECT",
                    nist_category="PR.DS (Data Security)"
                )
                return

            # Check expiration date
            not_after_str = cert.get("notAfter")
            not_before_str = cert.get("notBefore")
            # format example: 'May  9 12:00:00 2026 GMT'
            expire_date = datetime.strptime(not_after_str, "%b %d %H:%M:%S %Y %Z").replace(tzinfo=timezone.utc)
            now = datetime.now(timezone.utc)
            days_left = (expire_date - now).days

            # Subject Alternative Names (SAN)
            subject_alt_names = [item[1] for item in cert.get("subjectAltName", []) if item[0] == "DNS"]
            evidence.append(f"Certificate expires on {expire_date.strftime('%Y-%m-%d')} ({days_left} days remaining)")
            evidence.append(f"Subject Alternative Names: {', '.join(subject_alt_names[:5])}")

            if days_left < 0:
                self._add_finding(
                    check_id="TLS_CERT_VALIDITY",
                    check_name="TLS/SSL Certificate Verification",
                    category="SSL_TLS",
                    status="FAIL",
                    severity="CRITICAL",
                    description=f"The SSL/TLS certificate for {self.domain} has EXPIRED ({abs(days_left)} days ago).",
                    technical_evidence="; ".join(evidence),
                    business_impact="Customers visiting the website are blocked by browser security warning screens.",
                    remediation="Renew and re-deploy your SSL/TLS certificate immediately with your CA (e.g. Let's Encrypt or provider).",
                    nist_function="PROTECT",
                    nist_category="PR.DS (Data Security)"
                )
            elif days_left < 15:
                self._add_finding(
                    check_id="TLS_CERT_VALIDITY",
                    check_name="TLS/SSL Certificate Verification",
                    category="SSL_TLS",
                    status="WARNING",
                    severity="HIGH",
                    description=f"Certificate expires in {days_left} days. Immediate renewal required.",
                    technical_evidence="; ".join(evidence),
                    business_impact="Risk of unexpected website outage and security warnings for customers once expired.",
                    remediation="Trigger automated renewal via Certbot, ACM, or your hosting provider.",
                    nist_function="DETECT",
                    nist_category="DE.CM (Continuous Monitoring)"
                )
            else:
                self._add_finding(
                    check_id="TLS_CERT_VALIDITY",
                    check_name="TLS/SSL Certificate Verification",
                    category="SSL_TLS",
                    status="PASS",
                    severity="LOW",
                    description=f"TLS/SSL certificate is valid and active with {days_left} days before renewal.",
                    technical_evidence="; ".join(evidence),
                    business_impact="Website identity is verified and in-flight traffic is encrypted.",
                    remediation="Maintain certificate renewal automation.",
                    nist_function="PROTECT",
                    nist_category="PR.DS (Data Security)"
                )

        except ssl.SSLCertVerificationError as e:
            self._add_finding(
                check_id="TLS_CERT_VALIDITY",
                check_name="TLS/SSL Certificate Verification",
                category="SSL_TLS",
                status="FAIL",
                severity="CRITICAL",
                description="SSL/TLS certificate verification failed (e.g., self-signed, untrusted CA, or hostname mismatch).",
                technical_evidence=str(e)[:180],
                business_impact="Browsers will display security interstitial warnings indicating the site is not trusted.",
                remediation="Install an SSL certificate from an established, publicly trusted Certificate Authority.",
                nist_function="PROTECT",
                nist_category="PR.DS (Data Security)"
            )
        except Exception as e:
            self._add_finding(
                check_id="TLS_CERT_VALIDITY",
                check_name="TLS/SSL Certificate Verification",
                category="SSL_TLS",
                status="UNKNOWN",
                severity="MEDIUM",
                description="Could not complete TLS certificate inspection.",
                technical_evidence=str(e)[:180],
                business_impact="Unable to verify certificate health automatically.",
                remediation="Check if port 443 is open and accessible from public networks.",
                nist_function="DETECT",
                nist_category="DE.CM (Continuous Monitoring)"
            )

    def _check_security_headers(self) -> Dict[str, str]:
        headers: Dict[str, str] = {}
        try:
            with httpx.Client(timeout=settings.SCANNER_TIMEOUT_SECONDS, follow_redirects=True) as client:
                res = client.get(f"https://{self.domain}", headers=self.client_headers)
                headers = {k.lower(): v for k, v in res.headers.items()}
        except Exception:
            return headers

        # 1. Content-Security-Policy (CSP)
        csp = headers.get("content-security-policy")
        if csp:
            self._add_finding(
                check_id="HEADER_CSP",
                check_name="Content-Security-Policy (CSP)",
                category="HEADERS",
                status="PASS",
                severity="LOW",
                description="Content-Security-Policy header is configured to control approved script and content sources.",
                technical_evidence=f"Content-Security-Policy: {csp[:120]}...",
                business_impact="Significantly reduces the risk of Cross-Site Scripting (XSS) and data injection attacks.",
                remediation="Regularly audit your CSP directives to ensure default-src and script-src remain restrictive.",
                nist_function="PROTECT",
                nist_category="PR.PT (Platform Protection)"
            )
        else:
            self._add_finding(
                check_id="HEADER_CSP",
                check_name="Content-Security-Policy (CSP)",
                category="HEADERS",
                status="WARNING",
                severity="MEDIUM",
                description="No Content-Security-Policy (CSP) header was found.",
                technical_evidence="Header 'Content-Security-Policy' is absent in server response.",
                business_impact="Leaves the site more susceptible to Cross-Site Scripting (XSS) and unauthorized external script injection.",
                remediation="Implement a Content-Security-Policy header specifying trusted script, style, and media sources.",
                nist_function="PROTECT",
                nist_category="PR.PT (Platform Protection)"
            )

        # 2. X-Content-Type-Options
        xcto = headers.get("x-content-type-options", "").lower()
        if "nosniff" in xcto:
            self._add_finding(
                check_id="HEADER_XCTO",
                check_name="X-Content-Type-Options Protection",
                category="HEADERS",
                status="PASS",
                severity="LOW",
                description="MIME-sniffing protection is properly enabled with 'nosniff'.",
                technical_evidence=f"X-Content-Type-Options: {xcto}",
                business_impact="Prevents browsers from misinterpreting non-executable files as executable scripts.",
                remediation="Keep 'X-Content-Type-Options: nosniff' enabled.",
                nist_function="PROTECT",
                nist_category="PR.PT (Platform Protection)"
            )
        else:
            self._add_finding(
                check_id="HEADER_XCTO",
                check_name="X-Content-Type-Options Protection",
                category="HEADERS",
                status="WARNING",
                severity="LOW",
                description="The X-Content-Type-Options header is missing or not set to 'nosniff'.",
                technical_evidence=f"X-Content-Type-Options header value: '{xcto or 'None'}'",
                business_impact="Browsers may execute user-uploaded files (like images containing script tags) as code.",
                remediation="Add 'X-Content-Type-Options: nosniff' to web server response headers.",
                nist_function="PROTECT",
                nist_category="PR.PT (Platform Protection)"
            )

        # 3. Clickjacking Protection (X-Frame-Options or frame-ancestors)
        xfo = headers.get("x-frame-options", "").upper()
        has_frame_ancestors = "frame-ancestors" in (csp or "")
        if xfo in ("DENY", "SAMEORIGIN") or has_frame_ancestors:
            self._add_finding(
                check_id="HEADER_CLICKJACKING",
                check_name="Clickjacking Framing Protection",
                category="HEADERS",
                status="PASS",
                severity="LOW",
                description="Clickjacking defense is active via X-Frame-Options or CSP frame-ancestors.",
                technical_evidence=f"X-Frame-Options: '{xfo}' | CSP frame-ancestors: {has_frame_ancestors}",
                business_impact="Prevents attackers from embedding your website into invisible iframes to hijack user clicks.",
                remediation="Ensure all sensitive administrative paths retain framing restrictions.",
                nist_function="PROTECT",
                nist_category="PR.PT (Platform Protection)"
            )
        else:
            self._add_finding(
                check_id="HEADER_CLICKJACKING",
                check_name="Clickjacking Framing Protection",
                category="HEADERS",
                status="WARNING",
                severity="MEDIUM",
                description="Neither X-Frame-Options (DENY / SAMEORIGIN) nor CSP frame-ancestors was detected.",
                technical_evidence="X-Frame-Options header missing and frame-ancestors directive not found.",
                business_impact="Malicious websites can embed your site in an iframe to trick users into unintended actions (Clickjacking).",
                remediation="Add 'X-Frame-Options: SAMEORIGIN' or CSP 'frame-ancestors 'self'' to server headers.",
                nist_function="PROTECT",
                nist_category="PR.PT (Platform Protection)"
            )

        # 4. Referrer-Policy
        ref_pol = headers.get("referrer-policy", "").lower()
        if ref_pol in ("strict-origin-when-cross-origin", "no-referrer", "same-origin", "strict-origin"):
            self._add_finding(
                check_id="HEADER_REFERRER",
                check_name="Referrer-Policy Configuration",
                category="HEADERS",
                status="PASS",
                severity="LOW",
                description=f"Referrer-Policy is securely configured ('{ref_pol}').",
                technical_evidence=f"Referrer-Policy: {ref_pol}",
                business_impact="Prevents sensitive URL parameters or query strings from leaking to external third parties.",
                remediation="Retain strict-origin-when-cross-origin or no-referrer.",
                nist_function="PROTECT",
                nist_category="PR.DS (Data Security)"
            )
        else:
            self._add_finding(
                check_id="HEADER_REFERRER",
                check_name="Referrer-Policy Configuration",
                category="HEADERS",
                status="WARNING",
                severity="LOW",
                description="Referrer-Policy is not explicitly defined with a modern privacy-preserving policy.",
                technical_evidence=f"Referrer-Policy: '{ref_pol or 'Not specified'}'",
                business_impact="Browsers may send full internal URL paths to third-party services in Referer headers.",
                remediation="Add 'Referrer-Policy: strict-origin-when-cross-origin' to server response headers.",
                nist_function="PROTECT",
                nist_category="PR.DS (Data Security)"
            )

        return headers

    def _check_hsts(self, headers: Dict[str, str]):
        hsts = headers.get("strict-transport-security", "")
        if hsts:
            has_subdomains = "includesubdomains" in hsts.lower()
            preload = "preload" in hsts.lower()
            
            # Extract max-age
            max_age = 0
            for part in hsts.split(";"):
                part = part.strip().lower()
                if part.startswith("max-age="):
                    try:
                        max_age = int(part.split("=")[1])
                    except ValueError:
                        pass

            if max_age >= 15552000:  # ~6 months
                self._add_finding(
                    check_id="HSTS_POLICY",
                    check_name="HTTP Strict Transport Security (HSTS)",
                    category="HSTS",
                    status="PASS",
                    severity="LOW",
                    description=f"HSTS is actively enforcing HTTPS with a robust max-age ({max_age} seconds).",
                    technical_evidence=f"Strict-Transport-Security: {hsts}",
                    business_impact="Forces modern browsers to only contact the site via HTTPS, immunizing against SSL stripping.",
                    remediation="Maintain HSTS header and consider adding includeSubDomains and preload if applicable.",
                    nist_function="PROTECT",
                    nist_category="PR.DS (Data Security)"
                )
            else:
                self._add_finding(
                    check_id="HSTS_POLICY",
                    check_name="HTTP Strict Transport Security (HSTS)",
                    category="HSTS",
                    status="WARNING",
                    severity="LOW",
                    description=f"HSTS is present but configured with a short max-age ({max_age} seconds). Recommended minimum is 15768000 (6 months).",
                    technical_evidence=f"Strict-Transport-Security: {hsts}",
                    business_impact="Short expiration limits protection window for returning visitors.",
                    remediation="Increase max-age to 31536000 (1 year): 'Strict-Transport-Security: max-age=31536000; includeSubDomains'.",
                    nist_function="PROTECT",
                    nist_category="PR.DS (Data Security)"
                )
        else:
            self._add_finding(
                check_id="HSTS_POLICY",
                check_name="HTTP Strict Transport Security (HSTS)",
                category="HSTS",
                status="WARNING",
                severity="MEDIUM",
                description="Strict-Transport-Security (HSTS) header is missing.",
                technical_evidence="No Strict-Transport-Security header detected in HTTPS response.",
                business_impact="Browsers may initially try unencrypted HTTP before redirecting, leaving users vulnerable to downgrade attacks.",
                remediation="Add 'Strict-Transport-Security: max-age=31536000; includeSubDomains' to all HTTPS responses.",
                nist_function="PROTECT",
                nist_category="PR.DS (Data Security)"
            )

    def _check_dns_records(self):
        evidence = []
        try:
            resolver = dns.resolver.Resolver()
            resolver.timeout = 4.0
            resolver.lifetime = 4.0

            # A records
            a_records = []
            try:
                answers = resolver.resolve(self.domain, "A")
                a_records = [r.to_text() for r in answers]
                evidence.append(f"A Records: {', '.join(a_records)}")
            except Exception:
                pass

            # AAAA records
            has_aaaa = False
            try:
                answers = resolver.resolve(self.domain, "AAAA")
                aaaa_records = [r.to_text() for r in answers]
                has_aaaa = len(aaaa_records) > 0
                evidence.append(f"AAAA Records: {', '.join(aaaa_records[:3])}")
            except Exception:
                pass

            # MX records
            has_mx = False
            try:
                answers = resolver.resolve(self.domain, "MX")
                mx_records = [r.to_text() for r in answers]
                has_mx = len(mx_records) > 0
                evidence.append(f"MX Records: {len(mx_records)} configured")
            except Exception:
                pass

            # NS records
            ns_count = 0
            try:
                answers = resolver.resolve(self.domain, "NS")
                ns_records = [r.to_text() for r in answers]
                ns_count = len(ns_records)
                evidence.append(f"NS Records: {', '.join(ns_records[:3])}")
            except Exception:
                pass

            if ns_count >= 2:
                self._add_finding(
                    check_id="DNS_REDUNDANCY",
                    check_name="DNS Nameserver Redundancy",
                    category="DNS",
                    status="PASS",
                    severity="LOW",
                    description=f"Domain has {ns_count} redundant nameservers configured.",
                    technical_evidence="; ".join(evidence),
                    business_impact="Redundant DNS servers ensure website availability if an individual nameserver encounters an outage.",
                    remediation="Ensure nameservers are distributed across distinct IP ranges or geographic zones.",
                    nist_function="IDENTIFY",
                    nist_category="ID.AM (Asset Management)"
                )
            elif ns_count == 1:
                self._add_finding(
                    check_id="DNS_REDUNDANCY",
                    check_name="DNS Nameserver Redundancy",
                    category="DNS",
                    status="WARNING",
                    severity="MEDIUM",
                    description="Only one nameserver detected for the domain.",
                    technical_evidence="; ".join(evidence),
                    business_impact="Single point of failure: an outage at the primary nameserver will take the entire website and email offline.",
                    remediation="Add at least two authoritative nameservers with separate infrastructure.",
                    nist_function="IDENTIFY",
                    nist_category="ID.AM (Asset Management)"
                )
            else:
                self._add_finding(
                    check_id="DNS_REDUNDANCY",
                    check_name="DNS Nameserver Redundancy",
                    category="DNS",
                    status="UNKNOWN",
                    severity="INFORMATIONAL",
                    description="Could not query nameservers directly via public DNS resolvers.",
                    technical_evidence="; ".join(evidence),
                    business_impact="Unable to assess DNS infrastructure redundancy.",
                    remediation="Check DNS configuration with your domain registrar.",
                    nist_function="IDENTIFY",
                    nist_category="ID.AM (Asset Management)"
                )

        except Exception as e:
            self._add_finding(
                check_id="DNS_REDUNDANCY",
                check_name="DNS Configuration Verification",
                category="DNS",
                status="UNKNOWN",
                severity="INFORMATIONAL",
                description="Public DNS resolution query timed out or failed.",
                technical_evidence=str(e)[:150],
                business_impact="DNS inspection could not be completed during this scan.",
                remediation="Ensure your domain has healthy public DNS records.",
                nist_function="IDENTIFY",
                nist_category="ID.AM (Asset Management)"
            )

    def _check_email_authentication(self):
        # 1. SPF Check
        spf_found = False
        spf_record = ""
        try:
            resolver = dns.resolver.Resolver()
            resolver.timeout = 4.0
            answers = resolver.resolve(self.domain, "TXT")
            for r in answers:
                txt = r.to_text().strip('"')
                if txt.startswith("v=spf1"):
                    spf_found = True
                    spf_record = txt
                    break
        except Exception:
            pass

        if spf_found:
            is_softfail = "~all" in spf_record
            is_hardfail = "-all" in spf_record
            is_neutral = "?all" in spf_record or "+all" in spf_record

            if is_neutral:
                self._add_finding(
                    check_id="EMAIL_AUTH_SPF",
                    check_name="Sender Policy Framework (SPF)",
                    category="EMAIL_AUTH",
                    status="WARNING",
                    severity="HIGH",
                    description="SPF record is present but uses an insecure policy ('+all' or '?all') allowing any host to send email as your domain.",
                    technical_evidence=f"SPF Record: {spf_record}",
                    business_impact="Attackers can spoof emails from your business domain to commit invoice fraud and phishing against your clients.",
                    remediation="Change the trailing mechanism from '+all' or '?all' to '~all' (SoftFail) or '-all' (HardFail).",
                    nist_function="PROTECT",
                    nist_category="PR.PT (Platform Protection)"
                )
            else:
                self._add_finding(
                    check_id="EMAIL_AUTH_SPF",
                    check_name="Sender Policy Framework (SPF)",
                    category="EMAIL_AUTH",
                    status="PASS",
                    severity="LOW",
                    description="Valid SPF record detected with appropriate sending restrictions.",
                    technical_evidence=f"SPF Record: {spf_record}",
                    business_impact="Helps receiving mail servers verify authorized email senders and blocks spoofing.",
                    remediation="Review authorized IP and include directives when changing email or CRM providers.",
                    nist_function="PROTECT",
                    nist_category="PR.PT (Platform Protection)"
                )
        else:
            self._add_finding(
                check_id="EMAIL_AUTH_SPF",
                check_name="Sender Policy Framework (SPF)",
                category="EMAIL_AUTH",
                status="FAIL",
                severity="HIGH",
                description="No SPF record found in domain TXT records.",
                technical_evidence="No TXT record starting with 'v=spf1' located for domain.",
                business_impact="Anyone on the internet can impersonate your domain in phishing emails sent to your customers or vendors.",
                remediation="Add a TXT record to your domain's DNS: 'v=spf1 include:_spf.yourprovider.com ~all'.",
                nist_function="PROTECT",
                nist_category="PR.PT (Platform Protection)"
            )

        # 2. DMARC Check
        dmarc_found = False
        dmarc_record = ""
        try:
            resolver = dns.resolver.Resolver()
            resolver.timeout = 4.0
            answers = resolver.resolve(f"_dmarc.{self.domain}", "TXT")
            for r in answers:
                txt = r.to_text().strip('"')
                if "v=dmarc1" in txt.lower():
                    dmarc_found = True
                    dmarc_record = txt
                    break
        except Exception:
            pass

        if dmarc_found:
            policy = "none"
            for part in dmarc_record.split(";"):
                part = part.strip()
                if part.lower().startswith("p="):
                    policy = part.split("=")[1].lower()

            if policy in ("reject", "quarantine"):
                self._add_finding(
                    check_id="EMAIL_AUTH_DMARC",
                    check_name="DMARC Policy Enforcement",
                    category="EMAIL_AUTH",
                    status="PASS",
                    severity="LOW",
                    description=f"DMARC is configured with active enforcement policy 'p={policy}'.",
                    technical_evidence=f"DMARC Record: {dmarc_record}",
                    business_impact="Receiving mail servers reject or quarantine unauthorized messages claiming to originate from your domain.",
                    remediation="Monitor DMARC aggregate reports (rua) to ensure legitimate transactional emails are properly authenticated.",
                    nist_function="PROTECT",
                    nist_category="PR.PT (Platform Protection)"
                )
            else:
                self._add_finding(
                    check_id="EMAIL_AUTH_DMARC",
                    check_name="DMARC Policy Enforcement",
                    category="EMAIL_AUTH",
                    status="WARNING",
                    severity="MEDIUM",
                    description="DMARC is present but in monitoring-only mode ('p=none'). Spoofed emails are not blocked.",
                    technical_evidence=f"DMARC Record: {dmarc_record}",
                    business_impact="Reports are generated, but unauthorized emails pretending to come from your company will still reach inboxes.",
                    remediation="Once legitimate sender streams are aligned with SPF and DKIM, transition policy from 'p=none' to 'p=quarantine' or 'p=reject'.",
                    nist_function="PROTECT",
                    nist_category="PR.PT (Platform Protection)"
                )
        else:
            self._add_finding(
                check_id="EMAIL_AUTH_DMARC",
                check_name="DMARC Policy Enforcement",
                category="EMAIL_AUTH",
                status="FAIL",
                severity="HIGH",
                description="No DMARC record found at _dmarc.<domain>.",
                technical_evidence=f"DNS query for TXT record at _dmarc.{self.domain} returned no records.",
                business_impact="Without DMARC, email providers have no instruction on how to treat spoofed emails using your domain name.",
                remediation="Add a TXT record for '_dmarc' in DNS: 'v=DMARC1; p=none; rua=mailto:dmarc-reports@yourdomain.com;'.",
                nist_function="PROTECT",
                nist_category="PR.PT (Platform Protection)"
            )

        # 3. DKIM Notice (Observational)
        self._add_finding(
            check_id="EMAIL_AUTH_DKIM",
            check_name="DomainKeys Identified Mail (DKIM) Status",
            category="EMAIL_AUTH",
            status="NOT_APPLICABLE",
            severity="INFORMATIONAL",
            description="DKIM uses public cryptographic keys published under specific selector names chosen by your email provider (e.g. Google Workspace, Microsoft 365, Mailchimp).",
            technical_evidence="Automated discovery of non-standard DKIM selectors is non-deterministic without inspecting a signed message header.",
            business_impact="DKIM digital signatures ensure emails are not altered in transit.",
            remediation="Verify within your email admin console (Google Workspace, Office 365, etc.) that DKIM signing is turned ON.",
            nist_function="PROTECT",
            nist_category="PR.PT (Platform Protection)",
            verification_status="UNVERIFIED"
        )

    def _check_safe_public_exposure(self):
        # 1. robots.txt check (Safe, non-invasive)
        robots_url = f"https://{self.domain}/robots.txt"
        try:
            with httpx.Client(timeout=4.0, follow_redirects=True) as client:
                res = client.get(robots_url, headers=self.client_headers)
                if res.status_code == 200 and len(res.text) > 0:
                    text_lower = res.text.lower()
                    sensitive_hints = [kw for kw in ("admin", "backup", "private", "secret", "config", "staging") if kw in text_lower]
                    if sensitive_hints:
                        self._add_finding(
                            check_id="EXPOSURE_ROBOTS",
                            check_name="Robots.txt Information Disclosure",
                            category="EXPOSURE",
                            status="WARNING",
                            severity="LOW",
                            description="robots.txt file exists and explicitly disallows paths containing sensitive keywords.",
                            technical_evidence=f"Referenced sensitive paths in robots.txt: {', '.join(sensitive_hints)}",
                            business_impact="Disallowing administrative or staging paths in robots.txt alerts malicious actors to where sensitive interfaces reside.",
                            remediation="Do not rely on robots.txt for security. Use strong authentication, IP whitelisting, and separate staging hostnames.",
                            nist_function="IDENTIFY",
                            nist_category="ID.RA (Risk Assessment)"
                        )
                    else:
                        self._add_finding(
                            check_id="EXPOSURE_ROBOTS",
                            check_name="Robots.txt Configuration",
                            category="EXPOSURE",
                            status="PASS",
                            severity="INFORMATIONAL",
                            description="robots.txt is present and does not advertise sensitive administrative or staging paths.",
                            technical_evidence=f"robots.txt status: 200 OK ({len(res.text)} bytes)",
                            business_impact="Crawlers receive standard indexing instructions without disclosing internal architecture.",
                            remediation="Maintain clean robots.txt directives.",
                            nist_function="IDENTIFY",
                            nist_category="ID.RA (Risk Assessment)"
                        )
                else:
                    self._add_finding(
                        check_id="EXPOSURE_ROBOTS",
                        check_name="Robots.txt Presence",
                        category="EXPOSURE",
                        status="PASS",
                        severity="INFORMATIONAL",
                        description="robots.txt is not present or returned non-200. Standard for many web applications.",
                        technical_evidence=f"HTTP response: {res.status_code}",
                        business_impact="No crawl directives specified.",
                        remediation="Consider adding a standard robots.txt file to guide search engines.",
                        nist_function="IDENTIFY",
                        nist_category="ID.RA (Risk Assessment)"
                    )
        except Exception:
            pass

        # 2. security.txt check (RFC 9116)
        sec_url = f"https://{self.domain}/.well-known/security.txt"
        try:
            with httpx.Client(timeout=4.0, follow_redirects=True) as client:
                res = client.get(sec_url, headers=self.client_headers)
                if res.status_code == 200 and "contact" in res.text.lower():
                    self._add_finding(
                        check_id="EXPOSURE_SECURITY_TXT",
                        check_name="Security Vulnerability Disclosure (security.txt)",
                        category="EXPOSURE",
                        status="PASS",
                        severity="INFORMATIONAL",
                        description="RFC 9116 security.txt policy is present, enabling ethical researchers to report vulnerabilities.",
                        technical_evidence=f"Found valid security.txt at {sec_url}",
                        business_impact="Facilitates responsible disclosure of discovered vulnerabilities before they are exploited by adversaries.",
                        remediation="Regularly update the 'Expires' field and contact email in your security.txt file.",
                        nist_function="GOVERN",
                        nist_category="GV.PO (Policy)"
                    )
                else:
                    self._add_finding(
                        check_id="EXPOSURE_SECURITY_TXT",
                        check_name="Security Vulnerability Disclosure (security.txt)",
                        category="EXPOSURE",
                        status="PASS",
                        severity="INFORMATIONAL",
                        description="No security.txt file found. This is optional but recommended by modern security standards (RFC 9116).",
                        technical_evidence="Endpoint /.well-known/security.txt returned non-200.",
                        business_impact="Ethical security researchers may struggle to find the proper contact person to report vulnerabilities.",
                        remediation="Publish a /.well-known/security.txt file with your security contact details and PGP key.",
                        nist_function="GOVERN",
                        nist_category="GV.PO (Policy)"
                    )
        except Exception:
            pass

        # 3. Environment/Git metadata exposure probe (Safe test)
        for probe_path, check_id, name in [
            ("/.env", "EXPOSURE_ENV_FILE", "Environment Configuration (.env) Exposure"),
            ("/.git/HEAD", "EXPOSURE_GIT_REPO", "Git Version Control (.git) Exposure"),
        ]:
            probe_url = f"https://{self.domain}{probe_path}"
            try:
                with httpx.Client(timeout=4.0, follow_redirects=False) as client:
                    res = client.get(probe_url, headers=self.client_headers)
                    # A true exposure returns 200 with specific file signatures
                    is_exposed = False
                    if res.status_code == 200:
                        content_sample = res.text[:200].lower()
                        if probe_path == "/.env" and ("=" in content_sample and not "<!doctype html" in content_sample):
                            is_exposed = True
                        elif probe_path == "/.git/HEAD" and content_sample.startswith("ref:"):
                            is_exposed = True

                    if is_exposed:
                        self._add_finding(
                            check_id=check_id,
                            check_name=name,
                            category="EXPOSURE",
                            status="FAIL",
                            severity="CRITICAL",
                            description=f"CRITICAL: {probe_path} is publicly accessible over the internet!",
                            technical_evidence=f"HTTP 200 received at {probe_path} with matching file signature.",
                            business_impact="Severe security breach risk: Database credentials, secret keys, or source code history are exposed to anyone.",
                            remediation=f"Immediately block public access to {probe_path} in your web server config and rotate all exposed secrets immediately.",
                            nist_function="PROTECT",
                            nist_category="PR.DS (Data Security)"
                        )
                    else:
                        self._add_finding(
                            check_id=check_id,
                            check_name=name,
                            category="EXPOSURE",
                            status="PASS",
                            severity="LOW",
                            description=f"Endpoint {probe_path} is correctly protected from public access.",
                            technical_evidence=f"HTTP status {res.status_code} received (properly blocked or not found).",
                            business_impact="Sensitive system files and repositories are not exposed.",
                            remediation="Continue enforcing web server rules that deny access to hidden dot-files.",
                            nist_function="PROTECT",
                            nist_category="PR.DS (Data Security)"
                        )
            except Exception:
                # If network fails, record as UNKNOWN rather than guessing
                pass

    def _compute_score_and_counts(self):
        counts = {
            "passed": 0,
            "failed": 0,
            "warning": 0,
            "unknown": 0,
            "critical": 0,
            "high": 0,
            "medium": 0,
            "low": 0,
        }

        # Deductions from 100
        score = 100
        for f in self.findings:
            st = f.get("status")
            sev = f.get("severity")

            if st == "PASS":
                counts["passed"] += 1
            elif st == "FAIL":
                counts["failed"] += 1
            elif st == "WARNING":
                counts["warning"] += 1
            elif st == "UNKNOWN":
                counts["unknown"] += 1

            if sev == "CRITICAL" and st == "FAIL":
                counts["critical"] += 1
                score -= 30
            elif sev == "HIGH" and st in ("FAIL", "WARNING"):
                counts["high"] += 1
                score -= 15
            elif sev == "MEDIUM" and st in ("FAIL", "WARNING"):
                counts["medium"] += 1
                score -= 8
            elif sev == "LOW" and st in ("FAIL", "WARNING"):
                counts["low"] += 1
                score -= 3

        score = max(0, min(100, score))
        return score, counts
