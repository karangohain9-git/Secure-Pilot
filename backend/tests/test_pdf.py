from app.services.pdf_generator import generate_security_report_pdf

def test_pdf_generation():
    scan_sample = {
        "target_url": "https://testbusiness.com",
        "findings": [
            {
                "check_id": "HTTPS_TEST",
                "check_name": "HTTPS Redirection",
                "category": "HTTPS",
                "status": "PASS",
                "severity": "LOW",
                "description": "Secure HTTPS communication active.",
                "nist_function": "PROTECT",
            },
            {
                "check_id": "HEADER_CSP_TEST",
                "check_name": "Content Security Policy",
                "category": "HEADERS",
                "status": "WARNING",
                "severity": "MEDIUM",
                "description": "Missing CSP header.",
                "nist_function": "PROTECT",
            }
        ]
    }
    assessment_sample = [
        {
            "category": "Access Control",
            "question_text": "Is MFA enabled?",
            "answer": "YES",
            "risk_level": "INFORMATIONAL",
            "nist_category": "PR.AA",
        }
    ]

    pdf_bytes = generate_security_report_pdf(
        business_name="Test Business LLC",
        target_url="https://testbusiness.com",
        scan_data=scan_sample,
        assessment_data=assessment_sample,
        overall_score=85,
    )

    assert isinstance(pdf_bytes, bytes)
    assert len(pdf_bytes) > 1000
    assert pdf_bytes.startswith(b"%PDF")
