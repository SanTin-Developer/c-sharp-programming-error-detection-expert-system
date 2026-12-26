"""When no rule matches, the system asks for more evidence and accepts the student's answers."""
import pytest

from pedes import engine, evidence, knowledge
from pedes.knowledge import FOLDER, read_json


def rules_of(client):
    return client.get("/api/rules").get_json()["rules"]


def entries_of(client):
    return {entry["id"]: entry for entry in client.get("/api/rules").get_json()["entries"]}


def test_every_symptom_example_leads_to_its_entry(client):
    guide = read_json(FOLDER / "questions.json")
    rules = rules_of(client)
    entries = entries_of(client)
    for symptom in guide["symptoms"]:
        outcome = engine.infer(symptom["evidence"], rules, allow_draft=True)
        assert outcome["status"] == "diagnosed", symptom["id"]
        assert outcome["memory"]["diagnosis"] == symptom["entry"], symptom["id"]
        assert entries[symptom["entry"]]["broken_code"]
        assert entries[symptom["entry"]]["corrected_code"]


def test_unknown_error_gets_examples_to_choose_from(analyze):
    [result] = analyze('Console.PrintLine("Hi");\n')
    assert result["diagnosis"] is None
    request = result["request"]
    assert request["symptoms"]
    assert request["questions"] == []
    ids = {symptom["id"] for symptom in request["symptoms"]}
    assert "missing_semicolon" in ids
    missing = next(symptom for symptom in request["symptoms"] if symptom["id"] == "missing_semicolon")
    assert missing["entry"] == "CS_001"
    assert missing["broken_code"] and missing["corrected_code"]
    assert missing["name"] and missing["name_km"]


def test_diagnosed_error_does_not_ask_for_evidence(analyze):
    [result] = analyze("int age = 20;\nConsole.WriteLine(age)\n")
    assert result["diagnosis"]["id"] == "CS_001"
    assert result["request"] is None


@pytest.mark.parametrize("symptom_id, diagnosis", [
    ("missing_semicolon", "CS_001"),
    ("missing_closing_brace", "CS_002"),
    ("missing_closing_parenthesis", "CS_003"),
    ("single_quotes_for_text", "CS_004"),
    ("wrong_capitals", "CS_005"),
    ("undeclared_name", "CS_006"),
    ("text_in_number", "CS_007"),
    ("assignment_in_condition", "CS_008"),
    ("decimal_in_whole_number", "CS_009"),
])
def test_student_evidence_gives_the_diagnosis(client, symptom_id, diagnosis):
    guide = read_json(FOLDER / "questions.json")
    symptom = next(one for one in guide["symptoms"] if one["id"] == symptom_id)
    code = 'Console.PrintLine("Hi");\n'
    response = client.post("/api/analyze", json={"code": code, "evidence": symptom["evidence"]})
    assert response.status_code == 200
    [result] = response.get_json()["results"]
    assert result["diagnosis"]["id"] == diagnosis
    assert result["request"] is None
    assert result["facts"]["issue"] == symptom["evidence"]["issue"]


def test_answer_to_a_missing_evidence_question_can_diagnose(client):
    # CS0117 normally says the member does not exist (wrong_capitals is false).
    # If the student says the name only differs by capitals, the rule can diagnose it.
    code = 'Console.PrintLine("Hi");\n'
    plain = client.post("/api/analyze", json={"code": code}).get_json()["results"][0]
    assert plain["diagnosis"] is None
    response = client.post("/api/analyze", json={"code": code, "evidence": {"wrong_capitals": True}})
    [result] = response.get_json()["results"]
    assert result["diagnosis"]["id"] == "CS_005"


def test_questions_ask_only_for_what_rules_still_need():
    guide = read_json(FOLDER / "questions.json")
    rules = [
        {
            "rule_id": "Q",
            "status": "approved",
            "priority": 1,
            "conditions": {"error_code": "CS0029", "place": "condition", "is_assignment": True},
            "adds": {"issue": "X"},
        },
        {
            "rule_id": "MISMATCH",
            "status": "approved",
            "priority": 1,
            "conditions": {"error_code": "CS0029", "place": "variable_value", "is_assignment": False},
            "adds": {"issue": "Y"},
        },
    ]
    questions = evidence.questions_for({"error_code": "CS0029"}, rules, False, guide)
    assert [question["fact"] for question in questions] == ["is_assignment", "place"]
    assert all(question["options"] for question in questions)
    assert evidence.questions_for({"error_code": "CS0029", "place": "other"}, rules, False, guide) == []


def test_missing_evidence_questions_can_be_answered():
    # A rule that needs one fact the analyzer did not give: the response must ask for it.
    question = evidence.questions_for(
        {"error_code": "CS0000"},
        [{"rule_id": "X", "status": "draft", "priority": 1,
          "conditions": {"error_code": "CS0000", "expected_token": ";"},
          "adds": {"issue": "STATEMENT_NOT_ENDED"}}],
        True,
        knowledge.evidence_guide(),
    )
    assert [one["fact"] for one in question] == ["expected_token"]
    assert question[0].get("options") is None


@pytest.mark.parametrize("body", [
    {"code": 'Console.PrintLine("Hi");\n', "evidence": []},
    {"code": 'Console.PrintLine("Hi");\n', "evidence": {"nope": 1}},
    {"code": 'Console.PrintLine("Hi");\n', "evidence": {"place": ["condition"]}},
    {"code": 'Console.PrintLine("Hi");\n', "evidence": {"place": "x" * 101}},
    {"code": 'Console.PrintLine("Hi");\n', "evidence": {"name": None}},
])
def test_bad_evidence_is_rejected(client, body):
    response = client.post("/api/analyze", json=body)
    assert response.status_code == 400
    assert response.get_json()["error"] == "bad_evidence"


def test_history_saves_analysis_with_evidence(client):
    code = 'Console.PrintLine("Hi");\n'
    saved = client.post("/api/history", json={"code": code, "evidence": {"issue": "STATEMENT_NOT_ENDED"}})
    assert saved.status_code == 201
    body = saved.get_json()
    assert body["results"][0]["diagnosis"]["id"] == "CS_001"
    reopened = client.get(f"/api/history/{body['id']}").get_json()
    assert reopened["results"][0]["diagnosis"]["id"] == "CS_001"
