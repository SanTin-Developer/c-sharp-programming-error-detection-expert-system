"""Code in, explained diagnoses out: extract facts, infer once per problem, then explain."""
import logging

from . import engine, evidence, extractor, knowledge

log = logging.getLogger(__name__)


class Facts(dict):
    """Fills an explanation. A fact the extractor could not find shows as "…" instead of failing."""

    def __missing__(self, key):
        return "…"


def analyze(code, database, allow_draft, extra_evidence=None, guide=None):
    """Return one result per problem the analyzer reported, with its diagnosis and fix.

    `extra_evidence` holds facts the student confirmed in the app. They are used with the facts
    from the analyzer. When no rule diagnoses a problem, `request` holds questions and examples
    that ask the student for more evidence.
    """
    rules = knowledge.rules(database)
    entries = knowledge.entries(database)
    categories = knowledge.categories(database)
    lessons = knowledge.lessons(database)
    guide = guide or knowledge.evidence_guide()
    extra = extra_evidence or {}
    results = []
    for problem in extractor.extract(code):
        facts = {**problem["facts"], **extra}
        # When the student names the symptom (issue) themselves, trust it instead of the
        # compiler's error code so the two cannot disagree.
        active_rules = rules
        if "issue" in extra:
            active_rules = [rule for rule in rules if "issue" not in rule["adds"]]
        outcome = engine.infer(facts, active_rules, allow_draft)
        if outcome["status"] in {"conflict", "step_limit"}:
            log.warning("Knowledge base problem (%s) for facts %s", outcome["status"], facts)
        if outcome["memory"].get("hidden"):  # A rule decided that another problem already says it.
            continue
        # An observation describes code the compiler accepts. Without a diagnosis it is normal code.
        if problem["kind"] == "observation" and outcome["status"] != "diagnosed":
            continue
        diagnosis = None
        request = None
        if outcome["status"] == "diagnosed":
            memory = outcome["memory"]
            diagnosis = explain(entries[memory["diagnosis"]], categories, lessons,
                                Facts(memory, line=problem["line"]))
        elif problem["kind"] == "error":
            request = evidence.request_for(outcome["memory"], active_rules, allow_draft, entries, guide)
        result = {**problem, "facts": facts, "status": outcome["status"], "trace": outcome["trace"],
                  "diagnosis": diagnosis, "fix": problem.get("fix") if diagnosis else None,
                  "request": request}
        results.append(result)
    return results


def explain(entry, categories, lessons, facts):
    return {
        "id": entry["id"],
        "name": entry["name"],
        "name_km": entry["name_km"],
        "entry_status": entry["status"],
        "category": categories[entry["category"]],
        "lesson": lessons[entry["lesson"]],
        "topic": entry["topic"],
        **{field: entry[field].format_map(facts) for field in knowledge.EXPLANATIONS},
        "example": {"broken": entry["broken_code"], "corrected": entry["corrected_code"]},
        "source": entry["source"],
    }


def add_english(results, database):
    """Explanations saved before the app had English get it from the current entry."""
    entries = knowledge.entries(database)
    for result in results:
        diagnosis = result["diagnosis"]
        if diagnosis and "cause_en" not in diagnosis and diagnosis["id"] in entries:
            facts = Facts(result["facts"], line=result["line"])
            for field in ("cause_en", "fix_en"):
                diagnosis[field] = entries[diagnosis["id"]][field].format_map(facts)
    return results
