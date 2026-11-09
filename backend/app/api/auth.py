from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.security import verify_password, get_password_hash, create_access_token
from app.models.entities import User, Business, AuditLog
from app.schemas.schemas import UserCreate, UserLogin, UserOut, Token, BusinessOut
from app.api.deps import get_current_user, get_current_business

router = APIRouter(prefix="/auth", tags=["Authentication"])

@router.post("/register", response_model=Token, status_code=status.HTTP_201_CREATED)
def register(user_in: UserCreate, db: Session = Depends(get_db)):
    existing = db.query(User).filter(User.email == user_in.email.lower()).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="An account with this email already exists.",
        )

    hashed_pw = get_password_hash(user_in.password)
    new_user = User(
        email=user_in.email.lower(),
        full_name=user_in.full_name or user_in.email.split("@")[0].title(),
        hashed_password=hashed_pw,
        is_active=True,
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    # Automatically create initial business entity for the new user
    business_name = f"{new_user.full_name}'s Business"
    business = Business(
        name=business_name,
        owner_id=new_user.id,
        onboarding_completed=False,
    )
    db.add(business)

    # Audit log
    audit = AuditLog(
        business_id=business.id,
        user_id=new_user.id,
        action="USER_REGISTERED",
        details="User registered account and initial business entity created.",
    )
    db.add(audit)
    db.commit()

    token = create_access_token(subject=str(new_user.id))
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": new_user
    }

@router.post("/login", response_model=Token)
def login(login_in: UserLogin, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == login_in.email.lower()).first()
    if not user or not verify_password(login_in.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="User account is deactivated.",
        )

    token = create_access_token(subject=str(user.id))
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": user
    }

@router.get("/me")
def get_me(
    current_user: User = Depends(get_current_user),
    business: Business = Depends(get_current_business),
):
    return {
        "user": UserOut.from_orm(current_user),
        "business": BusinessOut.from_orm(business)
    }
