import io
from datetime import datetime, timezone
from typing import Dict, Any, List, Optional
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
    HRFlowable,
    KeepTogether,
)
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_RIGHT

def generate_security_report_pdf(
    business_name: str,
    target_url: str,
    scan_data: Optional[Dict[str, Any]] = None,
    assessment_data: Optional[List[Dict[str, Any]]] = None,
    overall_score: int = 75,
) -> bytes:
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=letter,
        rightMargin=40,
        leftMargin=40,
        topMargin=40,
        bottomMargin=40,
    )

    styles = getSampleStyleSheet()

    # Custom styles
    title_style = ParagraphStyle(
        "DocTitle",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=24,
        textColor=colors.HexColor("#0B1120"),
        spaceAfter=4,
    )
    subtitle_style = ParagraphStyle(
        "DocSubtitle",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=11,
        textColor=colors.HexColor("#2563EB"),
        spaceAfter=15,
    )
    h2_style = ParagraphStyle(
        "SectionH2",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=14,
        textColor=colors.HexColor("#0F172A"),
        spaceBefore=12,
        spaceAfter=6,
    )
    body_style = ParagraphStyle(
        "BodyDark",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=9.5,
        textColor=colors.HexColor("#334155"),
        leading=13,
    )
    small_style = ParagraphStyle(
        "SmallNote",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=8,
        textColor=colors.HexColor("#64748B"),
        leading=11,
    )
    cell_bold = ParagraphStyle(
        "CellBold",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=9,
        textColor=colors.HexColor("#0F172A"),
    )

    story = []

    # Title & Metadata
    story.append(Paragraph("SECURE PILOT", title_style))
    story.append(Paragraph("CYBERSECURITY POSTURE & RISK ASSESSMENT REPORT", subtitle_style))
    story.append(HRFlowable(width="100%", thickness=2, color=colors.HexColor("#2563EB"), spaceAfter=15))

    gen_date = datetime.now(timezone.utc).strftime("%B %d, %Y - %H:%M UTC")
    meta_data = [
        [Paragraph("<b>Target Organization:</b>", body_style), Paragraph(business_name, body_style),
         Paragraph("<b>Assessment Date:</b>", body_style), Paragraph(gen_date, body_style)],
        [Paragraph("<b>Assessed Website:</b>", body_style), Paragraph(target_url or "N/A", body_style),
         Paragraph("<b>Framework:</b>", body_style), Paragraph("NIST CSF 2.0 Aligned", body_style)]
    ]
    meta_table = Table(meta_data, colWidths=[120, 160, 100, 150])
    meta_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, -1), colors.HexColor("#F8FAFC")),
        ('BOX', (0, 0), (-1, -1), 0.5, colors.HexColor("#E2E8F0")),
        ('INNERGRID', (0, 0), (-1, -1), 0.5, colors.HexColor("#E2E8F0")),
        ('TOPPADDING', (0, 0), (-1, -1), 6),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
    ]))
    story.append(meta_table)
    story.append(Spacer(1, 15))

    # Executive Summary Card
    story.append(Paragraph("1. Executive Summary & Security Score", h2_style))
    score_color = "#10B981" if overall_score >= 80 else ("#F59E0B" if overall_score >= 60 else "#EF4444")
    summary_text = (
        f"Secure Pilot conducted an automated, non-invasive security assessment of <b>{target_url or business_name}</b>. "
        f"The calculated composite security posture score is <b>{overall_score} / 100</b>. "
        "This score evaluates public configuration resilience (TLS, HSTS, security headers, DNS, email authentication) "
        "combined with organizational cybersecurity governance policies."
    )
    story.append(Paragraph(summary_text, body_style))
    story.append(Spacer(1, 10))

    score_box_data = [
        [
            Paragraph(f"<font size=28 color='{score_color}'><b>{overall_score}</b></font><font size=14 color='#64748B'>/100</font>", styles["Normal"]),
            Paragraph(
                "<b>Status:</b> " + ("Resilient Posture" if overall_score >= 80 else ("Needs Attention" if overall_score >= 60 else "High Risk Vulnerabilities Detected")) +
                "<br/><font color='#64748B'>Scoring combines verified passive checks with weighted NIST CSF 2.0 risk deductions.</font>",
                body_style
            )
        ]
    ]
    score_box_table = Table(score_box_data, colWidths=[120, 410])
    score_box_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, -1), colors.HexColor("#F1F5F9")),
        ('BOX', (0, 0), (-1, -1), 1, colors.HexColor("#CBD5E1")),
        ('ALIGN', (0, 0), (0, 0), 'CENTER'),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('TOPPADDING', (0, 0), (-1, -1), 10),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 10),
    ]))
    story.append(score_box_table)
    story.append(Spacer(1, 15))

    # Module 1: Technically Verified Findings
    story.append(Paragraph("2. Technically Verified Website Security Findings", h2_style))
    story.append(Paragraph("The following checks were directly inspected against public servers without invasive penetration techniques:", body_style))
    story.append(Spacer(1, 8))

    findings = (scan_data or {}).get("findings", [])
    if findings:
        findings_table_data = [
            [
                Paragraph("<b>Check Name</b>", cell_bold),
                Paragraph("<b>Category</b>", cell_bold),
                Paragraph("<b>Status</b>", cell_bold),
                Paragraph("<b>Severity</b>", cell_bold),
                Paragraph("<b>NIST Function</b>", cell_bold),
            ]
        ]
        for f in findings:
            st = f.get("status", "UNKNOWN")
            sev = f.get("severity", "LOW")
            st_color = "#10B981" if st == "PASS" else ("#EF4444" if st == "FAIL" else "#F59E0B")
            findings_table_data.append([
                Paragraph(f"<b>{f.get('check_name')}</b><br/><font size=7 color='#64748B'>{f.get('description')[:90]}...</font>", body_style),
                Paragraph(f.get("category", ""), body_style),
                Paragraph(f"<font color='{st_color}'><b>{st}</b></font>", body_style),
                Paragraph(sev, body_style),
                Paragraph(f.get("nist_function", "PROTECT"), body_style),
            ])

        findings_table = Table(findings_table_data, colWidths=[200, 75, 75, 80, 100])
        findings_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor("#0F172A")),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
            ('BOX', (0, 0), (-1, -1), 0.5, colors.HexColor("#E2E8F0")),
            ('INNERGRID', (0, 0), (-1, -1), 0.5, colors.HexColor("#E2E8F0")),
            ('TOPPADDING', (0, 0), (-1, -1), 5),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 5),
        ]))
        story.append(findings_table)
    else:
        story.append(Paragraph("<i>No scan records available for this business yet.</i>", body_style))

    story.append(Spacer(1, 15))

    # Module 2: Questionnaire Findings
    if assessment_data:
        story.append(Paragraph("3. Self-Reported Cybersecurity Assessment", h2_style))
        story.append(Paragraph("Note: These responses represent self-reported policy and operational practices, distinguished from technical scan findings:", small_style))
        story.append(Spacer(1, 8))

        q_table_data = [
            [
                Paragraph("<b>Area / Question</b>", cell_bold),
                Paragraph("<b>Reported Status</b>", cell_bold),
                Paragraph("<b>Risk Level</b>", cell_bold),
                Paragraph("<b>NIST Category</b>", cell_bold),
            ]
        ]
        for item in assessment_data[:8]:
            ans = item.get("answer", "NO")
            ans_color = "#10B981" if ans == "YES" else ("#EF4444" if ans == "NO" else "#F59E0B")
            q_table_data.append([
                Paragraph(f"<b>{item.get('category')}</b><br/><font size=7 color='#64748B'>{item.get('question_text', '')[:100]}</font>", body_style),
                Paragraph(f"<font color='{ans_color}'><b>{ans}</b></font>", body_style),
                Paragraph(item.get("risk_level", "MEDIUM"), body_style),
                Paragraph(item.get("nist_category", ""), body_style),
            ])

        q_table = Table(q_table_data, colWidths=[230, 90, 90, 120])
        q_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor("#1E293B")),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
            ('BOX', (0, 0), (-1, -1), 0.5, colors.HexColor("#E2E8F0")),
            ('INNERGRID', (0, 0), (-1, -1), 0.5, colors.HexColor("#E2E8F0")),
            ('TOPPADDING', (0, 0), (-1, -1), 5),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 5),
        ]))
        story.append(q_table)

    story.append(Spacer(1, 20))

    # Disclaimer and Limitations
    story.append(Paragraph("4. Assessment Scope & Limitations", h2_style))
    disclaimer_text = (
        "<b>Important Disclaimer:</b> Secure Pilot provides non-invasive, external security hygiene analysis and self-reported risk assessment. "
        "This report does NOT constitute a full penetration test, source code audit, or certification of complete security. "
        "Secure Pilot complements rather than replaces endpoint detection, firewalls, and qualified incident response services. "
        "Technically verified findings represent server configuration states at the precise time of assessment."
    )
    story.append(Paragraph(disclaimer_text, small_style))

    # Build PDF
    doc.build(story)
    pdf_bytes = buffer.getvalue()
    buffer.close()
    return pdf_bytes
