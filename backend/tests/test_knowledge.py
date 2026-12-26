"""Every entry must recognise its own broken code and stay silent on its corrected code."""
import json
import re
import shutil

import pytest

from pedes import extractor, knowledge
from pedes.knowledge import FOLDER, read_json

ENTRIES = [read_json(path) for path in sorted((FOLDER / "entries").glob("*.json"))]
LESSONS = [read_json(path) for path in sorted((FOLDER / "lessons").glob("*.json"))]


@pytest.mark.parametrize("entry", ENTRIES, ids=lambda e: e["id"])
def test_broken_code_is_diagnosed(entry, analyze):
    results = analyze(entry["broken_code"])
    assert [r["diagnosis"] and r["diagnosis"]["id"] for r in results] == [entry["id"]]
    assert (results[0]["message"] or "").startswith(entry["compiler_output"] or "")
    assert (results[0]["message"] is None) == (entry["compiler_output"] is None)
    assert set(results[0]["facts"]) <= set(read_json(FOLDER / "facts.json"))
    explanation = results[0]["diagnosis"]
    assert explanation["lesson"]["id"] == entry["lesson"]
    assert "…" not in "".join(explanation[field] for field in knowledge.EXPLANATIONS), "a fact is missing"


@pytest.mark.parametrize("entry", ENTRIES, ids=lambda e: e["id"])
def test_corrected_code_has_no_problem(entry, analyze):
    assert analyze(entry["corrected_code"]) == []


def test_every_lesson_has_topics_and_mistakes():
    for lesson in LESSONS:
        assert lesson["topics"], lesson["id"]
        assert any(entry["lesson"] == lesson["id"] for entry in ENTRIES), lesson["id"]


@pytest.mark.parametrize("topic_id", [topic["id"] for lesson in LESSONS for topic in lesson["topics"]])
def test_example_of_a_lesson_is_correct(topic_id, client):
    """Lesson examples are checked with the real C# compiler; they are never executed."""
    topic = next(t for t in client.get("/api/rules").get_json()["topics"] if t["id"] == topic_id)
    assert topic["code"]
    assert topic["output"]
    assert client.post("/api/analyze", json={"code": topic["program"]}).get_json()["results"] == []


def apply_edits(code, edits):
    for edit in sorted(edits, key=lambda one: one["start"], reverse=True):
        code = code[:edit["start"]] + edit["text"] + code[edit["end"]:]
    return code


@pytest.mark.parametrize("entry", ENTRIES, ids=lambda e: e["id"])
def test_fix_repairs_the_broken_code_when_one_is_offered(entry, analyze):
    [result] = analyze(entry["broken_code"])
    if result["fix"] is None:
        return  # Some mistakes need the student's own choice, such as a type for a new variable.
    assert result["fix"]["before"] and result["fix"]["after"]
    assert result["fix"]["before"] != result["fix"]["after"]
    assert analyze(apply_edits(entry["broken_code"], result["fix"]["edits"])) == []


def test_every_fact_of_the_analyzer_is_listed():
    listed = set(read_json(FOLDER / "facts.json"))
    codes = [entry["broken_code"] for entry in ENTRIES]
    codes += [example["code"] for example in read_json(FOLDER / "examples.json")]
    for code in codes:
        for problem in extractor.extract(code):
            assert set(problem["facts"]) <= listed, problem["facts"]


RULE = {"rule_id": "X", "priority": 1, "conditions": {"name": "a"}, "adds": {"issue": "Y"}}


@pytest.mark.parametrize("change, reason", [
    ({"status": "approved"}, "needs a reviewer"),
    ({"status": "finished"}, "unknown status 'finished'"),
    ({"category": "spelling"}, "no category named 'spelling'"),
    ({"lesson": "threads"}, "no lesson named 'threads'"),
    ({"topic": "input"}, "no topic named 'input' in the lesson 'basics'"),
    ({"fix_en": ""}, "fix_en is empty"),
    ({"sample": ""}, "sample is empty"),
    ({"fix_en": "Write {nmae}."}, "no fact named 'nmae', did you mean 'name'"),
    ({"rules": [RULE | {"adds": {"diagnosis": "CS_999"}}]}, "X: no entry named 'CS_999'"),
    ({"rules": [RULE | {"conditions": {}}]}, "X: needs a valid status, conditions and adds"),
    ({"rules": [RULE | {"conditions": {"nmae": "a"}}]}, "X: there is no fact named 'nmae', did you mean 'name'"),
    ({"rules": [RULE | {"conditions": {"name": {"one_of": ["a"]}}}]}, "X: name: unknown test 'one_of'"),
    ({"rules": [RULE | {"priority": "high"}]}, "X: the priority must be a whole number"),
    ({"rules": [RULE, RULE]}, "X: another rule has the same rule_id"),
])
def test_bad_entry_stops_startup_with_the_reason(change, reason, tmp_path):
    folder = tmp_path / "knowledge"
    shutil.copytree(FOLDER, folder)
    path = folder / "entries" / "CS_001.json"
    path.write_text(json.dumps(read_json(path) | change), encoding="utf-8")
    with pytest.raises(ValueError, match=re.escape(reason)) as error:
        knowledge.load(tmp_path / "test.sqlite3", folder)
    assert "CS_001.json" in str(error.value) or "CS_999" in reason
