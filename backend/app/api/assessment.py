from typing import List, Dict, Any
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models.entities import Business, AssessmentResponse, AuditLog
from app.schemas.schemas import AssessmentSubmit, AssessmentResponseOut
from app.api.deps import get_current_business
from app.services.nist_assessment_data import ASSESSMENT_QUESTIONS, NIST_FUNCTIONS_DATA

router = APIRouter(prefix="/assessment", tags=["Cybersecurity Assessment"])

@router.get("/questions")
def get_questions():
    return {
        "questions": ASSESSMENT_QUESTIONS,
        "framework": "NIST CSF 2.0",
        "total_count": len(ASSESSMENT_QUESTIONS)
    }

@router.get("/responses", response_model=List[AssessmentResponseOut])
def get_responses(
    business: Business = Depends(get_current_business),
    db: Session = Depends(get_db)
):
    responses = (
        db.query(AssessmentResponse)
        .filter(AssessmentResponse.business_id == business.id)
        .all()
    )
    return responses

@router.post("/submit")
def submit_assessment(
    submission: AssessmentSubmit,
    business: Business = Depends(get_current_business),
    db: Session = Depends(get_db)
):
    question_map = {q["id"]: q for q in ASSESSMENT_QUESTIONS}

    for answer_item in submission.answers:
        q_id = answer_item.question_id
        if q_id not in question_map:
            continue

        q_info = question_map[q_id]
        existing = (
            db.query(AssessmentResponse)
            .filter(
                AssessmentResponse.business_id == business.id,
                AssessmentResponse.question_id == q_id
            )
            .first()
        )

        ans = answer_item.answer.upper()
        # Risk level logic
        if ans == "NO":
            risk = q_info["criticality"]
        elif ans == "PARTIAL":
            risk = "MEDIUM" if q_info["criticality"] == "CRITICAL" else "LOW"
        else:
            risk = "INFORMATIONAL"

        if existing:
            existing.answer = ans
            existing.risk_level = risk
            existing.notes = answer_item.notes
            existing.business_impact = q_info["risk_impact"]
            existing.recommendation = q_info["recommendation"]
        else:
            new_resp = AssessmentResponse(
                business_id=business.id,
                question_id=q_id,
                category=q_info["category"],
                question_text=q_info["question"],
                answer=ans,
                risk_level=risk,
                business_impact=q_info["risk_impact"],
                recommendation=q_info["recommendation"],
                nist_function=q_info["nist_function"],
                nist_category=q_info["nist_category"],
                notes=answer_item.notes,
            )
            db.add(new_resp)

    # Audit log
    audit = AuditLog(
        business_id=business.id,
        user_id=business.owner_id,
        action="ASSESSMENT_SUBMITTED",
        details=f"Updated {len(submission.answers)} questionnaire responses.",
    )
    db.add(audit)
    db.commit()

    return {"message": "Assessment submitted successfully."}

@router.get("/summary")
def get_assessment_summary(
    business: Business = Depends(get_current_business),
    db: Session = Depends(get_db)
):
    responses = (
        db.query(AssessmentResponse)
        .filter(AssessmentResponse.business_id == business.id)
        .all()
    )

    total_questions = len(ASSESSMENT_QUESTIONS)
    answered_count = len(responses)
    completion_rate = int((answered_count / total_questions) * 100) if total_questions > 0 else 0

    yes_count = sum(1 for r in responses if r.answer == "YES")
    no_count = sum(1 for r in responses if r.answer == "NO")
    partial_count = sum(1 for r in responses if r.answer == "PARTIAL")

    strengths = [r for r in responses if r.answer == "YES"]
    attention_areas = [r for r in responses if r.answer in ("NO", "PARTIAL")]

    return {
        "total_questions": total_questions,
        "answered_count": answered_count,
        "completion_rate": completion_rate,
        "counts": {
            "yes": yes_count,
            "no": no_count,
            "partial": partial_count,
        },
        "strengths": [
            {"id": s.question_id, "category": s.category, "question": s.question_text, "nist": s.nist_function}
            for s in strengths
        ],
        "areas_needing_attention": [
            {
                "id": a.question_id,
                "category": a.category,
                "question": a.question_text,
                "answer": a.answer,
                "risk_level": a.risk_level,
                "recommendation": a.recommendation,
                "business_impact": a.business_impact,
                "nist": a.nist_function,
            }
            for a in attention_areas
        ]
    }
