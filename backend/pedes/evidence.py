"""Turns an unexplained error into questions and examples that ask the student for more evidence."""
from . import conditions

MAX_QUESTIONS = 4


def request_for(memory, rules, allow_draft, entries, guide):
    """What to ask when no rule gave a diagnosis: missing evidence and examples to compare."""
    return {
        "questions": questions_for(memory, rules, allow_draft, guide),
        "symptoms": symptoms_for(guide, entries),
    }


def questions_for(memory, rules, allow_draft, guide):
    """Questions for facts that rules could still use, but the evidence does not have yet."""
    allowed = {"approved", "draft"} if allow_draft else {"approved"}
    known = set(memory)
    seen = set()
    found = []
    for rule in rules:
        if rule["status"] not in allowed:
            continue
        missing = conditions.facts_used(rule["conditions"]) - known
        if not missing or not can_still_match(rule["conditions"], known, memory):
            continue
        for name in sorted(missing):
            question = guide["facts"].get(name)
            if not question or name in seen:
                continue
            seen.add(name)
            found.append({"fact": name, **question})
            if len(found) >= MAX_QUESTIONS:
                return found
    return found


def can_still_match(rule_conditions, known, memory):
    """True when a known condition holds and every other checkable condition also holds."""
    matched = False
    for key, condition in rule_conditions.items():
        needed = conditions.facts_used({key: condition})
        if needed <= known:
            if not conditions.holds(key, condition, memory):
                return False
            matched = True
    return matched


def symptoms_for(guide, entries):
    """The common mistakes as examples the student can compare with their own code."""
    found = []
    for symptom in guide["symptoms"]:
        entry = entries[symptom["entry"]]
        found.append({
            "id": symptom["id"],
            "entry": symptom["entry"],
            "evidence": symptom["evidence"],
            "name": entry["name"],
            "name_km": entry["name_km"],
            "sample": entry["sample"],
            "broken_code": entry["broken_code"],
            "corrected_code": entry["corrected_code"],
        })
    return found
