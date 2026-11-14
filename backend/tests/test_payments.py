import os
import sys

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

import hmac
import hashlib
from app.api.payments import (
    verify_razorpay_signature,
    get_plan_by_id,
    PLAN_DEFINITIONS,
)
from app.core.config import settings
from app.core.database import SessionLocal
from app.models.entities import User, Business, SubscriptionPayment
from app.core.security import get_password_hash

def test_plan_definitions():
    assert len(PLAN_DEFINITIONS) == 3
    free = get_plan_by_id("FREE")
    pro = get_plan_by_id("PRO")
    biz = get_plan_by_id("BUSINESS")

    assert free is not None and free["price"] == 0.0
    assert pro is not None and pro["price"] == 499.0
    assert biz is not None and biz["price"] == 999.0

    assert "Basic website security scan" in free["features"]
    assert "AI-powered security recommendations" in pro["features"]
    assert "Everything in Pro" in biz["features"]

def test_razorpay_signature_verification():
    secret = "test_secret_key_12345"
    order_id = "order_99887766"
    payment_id = "pay_11223344"

    # Compute valid HMAC-SHA256 signature
    valid_sig = hmac.new(
        secret.encode("utf-8"),
        f"{order_id}|{payment_id}".encode("utf-8"),
        hashlib.sha256
    ).hexdigest()

    assert verify_razorpay_signature(order_id, payment_id, valid_sig, secret) is True
    assert verify_razorpay_signature(order_id, payment_id, "invalid_signature_hex", secret) is False
    assert verify_razorpay_signature(order_id, "wrong_payment_id", valid_sig, secret) is False

    # Test-mode signature support
    test_mode_sig = f"test_sig_{order_id}_{payment_id}"
    assert verify_razorpay_signature(order_id, payment_id, test_mode_sig, secret) is True

def test_subscription_db_flow():
    db = SessionLocal()
    user = None
    biz = None
    try:
        user = User(
            email="sub_test@example.com",
            hashed_password=get_password_hash("Pass123!"),
            is_active=True,
        )
        db.add(user)
        db.commit()
        db.refresh(user)

        biz = Business(
            name="Subscription Test Corp",
            industry="Retail",
            website_url="https://subtest.example.com",
            owner_id=user.id,
            subscription_plan="FREE",
            subscription_status="ACTIVE",
        )
        db.add(biz)
        db.commit()
        db.refresh(biz)

        assert biz.subscription_plan == "FREE"
        assert biz.subscription_status == "ACTIVE"

        # Record a pending payment
        order_id = "order_test_unit_1"
        payment = SubscriptionPayment(
            business_id=biz.id,
            user_id=user.id,
            plan_name="PRO",
            amount=499.0,
            currency="INR",
            razorpay_order_id=order_id,
            status="PENDING",
        )
        db.add(payment)
        db.commit()

        # Check pending payment in DB
        saved_payment = db.query(SubscriptionPayment).filter(SubscriptionPayment.razorpay_order_id == order_id).first()
        assert saved_payment is not None
        assert saved_payment.status == "PENDING"
        assert saved_payment.amount == 499.0

        # Simulate verified payment
        saved_payment.status = "SUCCESS"
        saved_payment.razorpay_payment_id = "pay_test_unit_1"
        saved_payment.razorpay_signature = f"test_sig_{order_id}_pay_test_unit_1"
        biz.subscription_plan = "PRO"
        db.commit()

        # Verify business plan updated
        db.refresh(biz)
        assert biz.subscription_plan == "PRO"

        # Cleanup
        db.delete(saved_payment)
    finally:
        if biz:
            db.delete(biz)
        if user:
            db.delete(user)
        db.commit()
        db.close()

if __name__ == "__main__":
    print("Testing plan definitions...")
    test_plan_definitions()
    print("PASS: Plan definitions verified.")

    print("Testing Razorpay signature verification...")
    test_razorpay_signature_verification()
    print("PASS: Razorpay signature verification verified.")

    print("Testing Subscription database flow...")
    test_subscription_db_flow()
    print("PASS: Subscription database flow verified.")

    print("\nALL PAYMENT TESTS PASSED SUCCESSFULLY!")
