from app.services.nist_assessment_data import ASSESSMENT_QUESTIONS, NIST_FUNCTIONS_DATA

def test_assessment_structure():
    assert len(ASSESSMENT_QUESTIONS) >= 10
    for q in ASSESSMENT_QUESTIONS:
        assert "id" in q
        assert "question" in q
        assert "risk_impact" in q
        assert "recommendation" in q
        assert "nist_function" in q
        assert q["nist_function"] in NIST_FUNCTIONS_DATA

def test_nist_six_functions():
    required_functions = {"GOVERN", "IDENTIFY", "PROTECT", "DETECT", "RESPOND", "RECOVER"}
    assert set(NIST_FUNCTIONS_DATA.keys()) == required_functions
