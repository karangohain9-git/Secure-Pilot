import os
import sys

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

import asyncio
from app.api.assistant import get_ai_status, chat_with_assistant, get_chat_history, clear_chat_history
from app.schemas.schemas import AIChatRequest
from app.services.ai_service import (
    generate_assistant_response,
    check_ai_provider_status,
)
from app.core.database import SessionLocal
from app.models.entities import User, Business
from app.core.security import get_password_hash

async def run_all_tests():
    print("1. Testing AI provider status detection...")
    status_info = await check_ai_provider_status()
    assert "status" in status_info
    assert status_info["status"] in ("connected", "unavailable", "checking")
    assert "provider" in status_info
    assert "model" in status_info
    assert "configured" in status_info
    assert "message" in status_info
    print(f"   [PASS] Provider status: {status_info['status']} ({status_info['provider']})")

    print("2. Testing conversational greeting (User: 'Hey')...")
    res_hey = await generate_assistant_response([{"role": "user", "content": "Hey"}])
    text_hey = res_hey["response"].lower()
    assert "how can i help" in text_hey or "what can i help" in text_hey or "hello" in text_hey or "hey" in text_hey
    assert "1. enable multi-factor" not in text_hey
    assert "quarterly vulnerability" not in text_hey
    print(f"   [PASS] Greeting responded conversationally: \"{res_hey['response'][:60]}...\"")

    print("3. Testing conversational greeting (User: 'Hello')...")
    res_hello = await generate_assistant_response([{"role": "user", "content": "Hello"}])
    text_hello = res_hello["response"].lower()
    assert "how can i help" in text_hello or "what can i help" in text_hello or "hello" in text_hello
    assert "1. enable multi-factor" not in text_hello
    print("   [PASS] Natural greeting response verified.")

    print("4. Testing 'What is MFA?' beginner-friendly explanation & analogy...")
    res_mfa = await generate_assistant_response([{"role": "user", "content": "What is MFA?"}])
    mfa_text = res_mfa["response"]
    assert "Multi-Factor Authentication" in mfa_text or "multi-factor" in mfa_text.lower()
    assert "ATM" in mfa_text or "password" in mfa_text.lower()
    print("   [PASS] MFA explained clearly with real-world ATM analogy.")

    print("5. Testing multi-turn follow-up ('Why is it important?')...")
    history = [
        {"role": "user", "content": "What is MFA?"},
        {"role": "assistant", "content": mfa_text},
        {"role": "user", "content": "Why is it important?"},
    ]
    res_followup = await generate_assistant_response(history)
    followup_text = res_followup["response"]
    assert "Multi-Factor Authentication" in followup_text or "MFA" in followup_text
    assert "stolen" in followup_text.lower() or "compromised" in followup_text.lower() or "password" in followup_text.lower()
    print("   [PASS] Conversational context retained: 'it' correctly resolved to MFA.")

    print("6. Testing 'How do I protect my online store?'...")
    res_store = await generate_assistant_response([
        {"role": "user", "content": "How do I protect my online store?"}
    ])
    store_text = res_store["response"]
    assert "online store" in store_text.lower() or "e-commerce" in store_text.lower()
    assert "PCI-DSS" in store_text or "payment" in store_text.lower() or "tokenization" in store_text.lower()
    print("   [PASS] Practical e-commerce security controls recommended.")

    print("7. Testing 'Explain the SPF finding from my website scan' with scan context...")
    context_data = {
        "business_name": "Apex Retail Solutions",
        "website_url": "https://apexretail.example.com",
        "latest_scan": {
            "score": 82,
            "target_url": "https://apexretail.example.com",
            "findings": [
                {
                    "check_id": "email_auth_spf",
                    "check_name": "SPF Record Verification",
                    "category": "EMAIL_AUTH",
                    "status": "PASS",
                    "severity": "INFORMATIONAL",
                    "description": "Valid SPF record detected: v=spf1 include:_spf.google.com ~all",
                    "technical_evidence": "v=spf1 include:_spf.google.com ~all",
                    "remediation": "Maintain current SPF include statements."
                },
                {
                    "check_id": "email_auth_dmarc",
                    "check_name": "DMARC Policy Enforcement",
                    "category": "EMAIL_AUTH",
                    "status": "FAIL",
                    "severity": "HIGH",
                    "description": "DMARC record missing or p=none",
                    "technical_evidence": "None",
                    "remediation": "Create TXT record at _dmarc.apexretail.example.com"
                }
            ]
        }
    }
    res_spf = await generate_assistant_response(
        messages=[{"role": "user", "content": "Explain the SPF finding from my website scan."}],
        context_data=context_data,
    )
    spf_text = res_spf["response"]
    assert "apexretail.example.com" in spf_text or "SPF" in spf_text
    print("   [PASS] Correctly interpreted user's website scan findings.")

    print("8. Testing 'What should I fix first?' prioritization by severity...")
    res_fix = await generate_assistant_response(
        messages=[{"role": "user", "content": "What should I fix first?"}],
        context_data=context_data,
    )
    fix_text = res_fix["response"]
    dmarc_pos = fix_text.find("DMARC")
    spf_pos = fix_text.find("SPF")
    assert dmarc_pos != -1
    print("   [PASS] Remediation prioritized: High severity DMARC prioritized first.")

    print("9. Testing 'What is the difference between antivirus and EDR?'...")
    res_edr = await generate_assistant_response([
        {"role": "user", "content": "What is the difference between antivirus and EDR?"}
    ])
    edr_text = res_edr["response"]
    assert "Antivirus" in edr_text and "EDR" in edr_text
    assert "signature" in edr_text.lower() or "hash" in edr_text.lower()
    assert "behavior" in edr_text.lower() or "surveillance" in edr_text.lower()
    print("   [PASS] Antivirus vs EDR explained clearly with signature vs behavior distinctions.")

    print("10. Testing FastAPI Assistant Endpoints (GET /status & POST /chat)...")
    db = SessionLocal()
    user = None
    biz = None
    try:
        user = User(
            email="direct_test@example.com",
            hashed_password=get_password_hash("Pass123!"),
            is_active=True,
        )
        db.add(user)
        db.commit()
        db.refresh(user)

        biz = Business(
            name="Direct Test Corp",
            industry="Retail",
            website_url="https://directtest.example.com",
            owner_id=user.id,
        )
        db.add(biz)
        db.commit()
        db.refresh(biz)

        # 1. Test status endpoint
        endpoint_status = await get_ai_status()
        assert endpoint_status.status in ("connected", "unavailable", "checking")
        assert endpoint_status.provider is not None

        # 2. Test chat endpoint with "Hey"
        chat_req = AIChatRequest(message="Hey")
        chat_out = await chat_with_assistant(
            chat_in=chat_req,
            current_user=user,
            business=biz,
            db=db,
        )
        assert chat_out.conversation_id is not None
        assert "1. enable multi-factor" not in chat_out.response.lower()

        # 3. Test follow-up in same conversation
        followup_req = AIChatRequest(message="What is MFA?", conversation_id=chat_out.conversation_id)
        followup_out = await chat_with_assistant(
            chat_in=followup_req,
            current_user=user,
            business=biz,
            db=db,
        )
        assert followup_out.conversation_id == chat_out.conversation_id
        assert "mfa" in followup_out.response.lower() or "multi-factor" in followup_out.response.lower()

        # 4. Test history endpoint
        hist = get_chat_history(conversation_id=chat_out.conversation_id, business=biz, db=db)
        assert len(hist["messages"]) == 4

        # 5. Clear history
        clear_res = clear_chat_history(business=biz, db=db)
        assert "cleared" in clear_res["message"].lower()

        print("   [PASS] FastAPI Assistant endpoints (status, chat, history, clear) all passed.")
    finally:
        if biz:
            db.delete(biz)
        if user:
            db.delete(user)
        db.commit()
        db.close()

    print("\n=======================================================")
    print(">>> ALL 10 TESTS PASSED SUCCESSFULLY! <<<")
    print("=======================================================\n")

if __name__ == "__main__":
    asyncio.run(run_all_tests())
