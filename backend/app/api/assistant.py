from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models.entities import Business, User, AIConversation, AIMessage, Scan, ScanFinding, AssessmentResponse
from app.schemas.schemas import AIChatRequest, AIChatResponse, AIStatusResponse
from app.api.deps import get_current_user, get_current_business
from app.services.ai_service import generate_assistant_response, check_ai_provider_status

router = APIRouter(prefix="/assistant", tags=["AI Cybersecurity Assistant"])

@router.get("/status", response_model=AIStatusResponse)
async def get_ai_status():
    """
    Check and return the operational connectivity and authentication status
    of the AI Cyber Advisor provider.
    """
    return await check_ai_provider_status()

@router.post("/chat", response_model=AIChatResponse)
async def chat_with_assistant(
    chat_in: AIChatRequest,
    current_user: User = Depends(get_current_user),
    business: Business = Depends(get_current_business),
    db: Session = Depends(get_db),
):
    # Retrieve or create conversation
    conv = None
    if chat_in.conversation_id:
        conv = (
            db.query(AIConversation)
            .filter(
                AIConversation.id == chat_in.conversation_id,
                AIConversation.business_id == business.id,
            )
            .first()
        )

    if not conv:
        conv = AIConversation(
            business_id=business.id,
            user_id=current_user.id,
            title=chat_in.message[:50] if chat_in.message else "Cybersecurity Consultation"
        )
        db.add(conv)
        db.commit()
        db.refresh(conv)

    # Save user message
    user_msg = AIMessage(
        conversation_id=conv.id,
        role="user",
        content=chat_in.message
    )
    db.add(user_msg)
    db.commit()

    # Gather comprehensive business context
    latest_scan = (
        db.query(Scan)
        .filter(Scan.business_id == business.id)
        .order_by(Scan.created_at.desc())
        .first()
    )

    scan_info = None
    if latest_scan:
        findings_list = []
        for f in latest_scan.findings:
            findings_list.append({
                "check_id": f.check_id,
                "check_name": f.check_name,
                "category": f.category,
                "status": f.status,
                "severity": f.severity,
                "description": f.description,
                "technical_evidence": f.technical_evidence,
                "remediation": f.remediation,
            })
        scan_info = {
            "score": latest_scan.overall_score,
            "target_url": latest_scan.target_url,
            "passed_count": latest_scan.passed_count,
            "failed_count": latest_scan.failed_count,
            "warning_count": latest_scan.warning_count,
            "critical_count": latest_scan.critical_count,
            "high_count": latest_scan.high_count,
            "medium_count": latest_scan.medium_count,
            "low_count": latest_scan.low_count,
            "findings": findings_list,
        }

    # Assessment gaps and strengths
    assessment_records = (
        db.query(AssessmentResponse)
        .filter(AssessmentResponse.business_id == business.id)
        .all()
    )
    assessment_gaps = [
        {
            "question_id": a.question_id,
            "category": a.category,
            "question_text": a.question_text,
            "answer": a.answer,
            "risk_level": a.risk_level,
            "recommendation": a.recommendation,
        }
        for a in assessment_records
        if a.answer in ("NO", "PARTIAL")
    ]
    assessment_strengths = [
        {
            "question_id": a.question_id,
            "category": a.category,
            "question_text": a.question_text,
            "answer": a.answer,
        }
        for a in assessment_records
        if a.answer == "YES"
    ]

    domains = [w.domain for w in business.websites if w.domain]
    if not domains and business.website_url:
        cleaned_domain = business.website_url.replace("https://", "").replace("http://", "").split("/")[0]
        if cleaned_domain:
            domains = [cleaned_domain]

    context_data = {
        "business_name": business.name,
        "industry": business.industry,
        "website_url": business.website_url,
        "size": business.size,
        "employees_count": business.employees_count,
        "hosting_provider": business.hosting_provider,
        "email_provider": business.email_provider,
        "controls": {
            "mfa_enabled": business.mfa_enabled,
            "regular_backups": business.regular_backups,
            "antivirus_installed": business.antivirus_installed,
            "uses_online_payments": business.uses_online_payments,
            "stores_customer_data": business.stores_customer_data,
        },
        "managed_domains": domains,
        "latest_scan": scan_info,
        "assessment_gaps": assessment_gaps,
        "assessment_strengths": assessment_strengths,
    }

    if chat_in.context_data:
        for k, v in chat_in.context_data.items():
            if k not in context_data or not context_data[k]:
                context_data[k] = v

    # Fetch last 12 messages for conversation continuity (bounded context)
    history_msgs = (
        db.query(AIMessage)
        .filter(AIMessage.conversation_id == conv.id)
        .order_by(AIMessage.created_at.desc())
        .limit(12)
        .all()
    )
    history_msgs.reverse()
    formatted_history = [{"role": m.role, "content": m.content} for m in history_msgs]

    # Generate response via AI Service (Gemini or curated domain fallback)
    ai_result = await generate_assistant_response(
        messages=formatted_history,
        context_data=context_data,
    )

    assistant_text = ai_result["response"]

    # Save assistant message
    asst_msg = AIMessage(
        conversation_id=conv.id,
        role="assistant",
        content=assistant_text
    )
    db.add(asst_msg)
    db.commit()

    return AIChatResponse(
        conversation_id=conv.id,
        response=assistant_text,
        provider=ai_result["provider"],
        is_fallback=ai_result["is_fallback"],
        configured=ai_result["configured"],
        status_message=ai_result.get("status_message"),
    )

@router.get("/history")
def get_chat_history(
    conversation_id: Optional[int] = None,
    business: Business = Depends(get_current_business),
    db: Session = Depends(get_db),
):
    query = db.query(AIConversation).filter(AIConversation.business_id == business.id)
    if conversation_id:
        conv = query.filter(AIConversation.id == conversation_id).first()
    else:
        conv = query.order_by(AIConversation.updated_at.desc()).first()

    if not conv:
        return {"conversation_id": None, "messages": []}

    messages = (
        db.query(AIMessage)
        .filter(AIMessage.conversation_id == conv.id)
        .order_by(AIMessage.created_at.asc())
        .all()
    )

    return {
        "conversation_id": conv.id,
        "title": conv.title,
        "messages": [
            {"id": m.id, "role": m.role, "content": m.content, "created_at": m.created_at}
            for m in messages
        ]
    }

@router.delete("/history")
def clear_chat_history(
    business: Business = Depends(get_current_business),
    db: Session = Depends(get_db),
):
    convs = db.query(AIConversation).filter(AIConversation.business_id == business.id).all()
    for c in convs:
        db.delete(c)
    db.commit()
    return {"message": "AI conversation history cleared successfully."}
