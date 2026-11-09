from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models.entities import Business, AuditLog
from app.schemas.schemas import BusinessOut, BusinessUpdate
from app.api.deps import get_current_user, get_current_business

router = APIRouter(prefix="/businesses", tags=["Business Management"])

@router.get("/me", response_model=BusinessOut)
def get_my_business(business: Business = Depends(get_current_business)):
    return business

@router.put("/me", response_model=BusinessOut)
def update_my_business(
    update_in: BusinessUpdate,
    business: Business = Depends(get_current_business),
    db: Session = Depends(get_db),
):
    update_data = update_in.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(business, field, value)

    # If key fields are set, mark onboarding as completed
    if update_in.name and (update_in.website_url or update_in.industry):
        business.onboarding_completed = True

    audit = AuditLog(
        business_id=business.id,
        user_id=business.owner_id,
        action="BUSINESS_PROFILE_UPDATED",
        details=f"Updated fields: {list(update_data.keys())}",
    )
    db.add(audit)
    db.commit()
    db.refresh(business)
    return business
