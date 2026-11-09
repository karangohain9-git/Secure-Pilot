import pytest
from app.core.security import get_password_hash, verify_password, create_access_token, decode_access_token
from app.core.database import SessionLocal, Base, engine
from app.models.entities import User, Business, Scan

def test_password_hashing():
    raw = "MySuperSecretPass123!"
    hashed = get_password_hash(raw)
    assert hashed != raw
    assert verify_password(raw, hashed)
    assert not verify_password("WrongPassword!", hashed)

def test_jwt_token_flow():
    token = create_access_token("42")
    payload = decode_access_token(token)
    assert payload is not None
    assert payload["sub"] == "42"

def test_business_data_isolation():
    db = SessionLocal()
    try:
        # Create user A and user B
        user_a = User(email="test_a@test.com", hashed_password=get_password_hash("pass"), is_active=True)
        user_b = User(email="test_b@test.com", hashed_password=get_password_hash("pass"), is_active=True)
        db.add_all([user_a, user_b])
        db.commit()

        # Business A and Business B
        biz_a = Business(name="Corp A", owner_id=user_a.id)
        biz_b = Business(name="Corp B", owner_id=user_b.id)
        db.add_all([biz_a, biz_b])
        db.commit()

        # Scan for Business A
        scan_a = Scan(business_id=biz_a.id, target_url="https://corpa.com", overall_score=90)
        db.add(scan_a)
        db.commit()

        # Verify that querying scans for Business B never returns scans belonging to Business A
        b_scans = db.query(Scan).filter(Scan.business_id == biz_b.id).all()
        assert len(b_scans) == 0

        a_scans = db.query(Scan).filter(Scan.business_id == biz_a.id).all()
        assert len(a_scans) == 1
        assert a_scans[0].target_url == "https://corpa.com"

        # Cleanup
        db.delete(scan_a)
        db.delete(biz_a)
        db.delete(biz_b)
        db.delete(user_a)
        db.delete(user_b)
        db.commit()
    finally:
        db.close()
