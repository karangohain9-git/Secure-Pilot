from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models.entities import Business, User, AIConversation, AIMessage, Scan, ScanFinding, AssessmentResponse
from app.schemas.schemas import AIChatRequest, AIChatResponse
from app.api.deps import get_current_user, get_current_business
from app.services.ai_service import generate_assistant_response

router = APIRouter(prefix="/assistant", tags=["AI Cybersecurity Assistant"])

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

    # Gather business context (latest scan findings, assessment gaps)
    latest_scan = (
        db.query(Scan)
        .filter(Scan.business_id == business.id)
        .order_by(Scan.created_at.desc())
        .first()
    )
    context_data = {
        "business_name": business.name,
        "industry": business.industry,
        "website_url": business.website_url,
    }
    if latest_scan:
        context_data["latest_scan"] = {
            "score": latest_scan.overall_score,
            "target_url": latest_scan.target_url,
            "failed_findings": [
                {"name": f.check_name, "severity": f.severity, "desc": f.description}
                for f in latest_scan.findings if f.status in ("FAIL", "WARNING")
            ][:5]
        }

    # Fetch previous messages for conversation continuity
    history_msgs = (
        db.query(AIMessage)
        .filter(AIMessage.conversation_id == conv.id)
        .order_by(AIMessage.created_at.asc())
        .all()
    )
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
