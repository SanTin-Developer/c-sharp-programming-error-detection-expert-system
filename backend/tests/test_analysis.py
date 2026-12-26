"""Starter mistakes must get the right diagnosis, and correct code must get none."""
import pytest

from pedes.knowledge import FOLDER, read_json


def diagnoses(results):
    return [r["diagnosis"] and r["diagnosis"]["id"] for r in results]


def test_three_mistake_example(analyze):
    results = analyze(read_json(FOLDER / "examples.json")[0]["code"])
    assert [(r["line"], r["diagnosis"]["id"]) for r in results] == [(1, "CS_007"), (2, "CS_006"), (2, "CS_001")]


def test_examples_without_compiler_errors(analyze):
    examples = read_json(FOLDER / "examples.json")
    assert analyze(examples[1]["code"]) == []  # A hidden mistake is not a compiler error.
    assert analyze(examples[2]["code"]) == []


@pytest.mark.parametrize("code, expected", [
    ("int age = 20;\nConsole.WriteLine(age)\n", ["CS_001"]),
    # Missing ; after a declaration on a line followed by another statement is reported as "',' expected".
    ("int age = 20\nConsole.WriteLine(age);\n", ["CS_001"]),
    ('if (true) {\n    Console.WriteLine("Hi");\n', ["CS_002"]),
    ('Console.WriteLine("Hi";\n', ["CS_003"]),
    ("string s = 'Hello';\nConsole.WriteLine(s);\n", ["CS_004"]),
    ('console.WriteLine("Hi");\n', ["CS_005"]),
    ('Console.writeline("Hi");\n', ["CS_005"]),
    ("int Age = 20;\nConsole.WriteLine(age);\n", ["CS_005"]),
    ("Console.WriteLine(name);\n", ["CS_006"]),
    ('int age = "20";\nConsole.WriteLine(age);\n', ["CS_007"]),
    ('int age = 18;\nif (age = 20) {\n    Console.WriteLine("Adult");\n}\n', ["CS_008"]),
    ("int price = 9.99;\nConsole.WriteLine(price);\n", ["CS_009"]),
    # Real compiler errors outside the starter knowledge base keep the compiler message.
    ('Console.PrintLine("Hi");\n', [None]),
    ("bool flag = 5;\nConsole.WriteLine(flag);\n", [None]),
    ("int x = ;\n", [None]),
])
def test_diagnosis_fits_the_mistake(code, expected, analyze):
    results = analyze(code)
    assert diagnoses(results) == expected
    assert all(r["diagnosis"] or r["message"] for r in results)


@pytest.mark.parametrize("code", [
    'Console.WriteLine("Hello!");\n',
    'int age = 20;\nif (age == 20) {\n    Console.WriteLine("Adult");\n}\n',
    'string s = "Hi";\nConsole.WriteLine(s.Length);\n',
    'for (int i = 0; i < 3; i++) {\n    Console.WriteLine(i);\n}\n',
    'int[] a = { 1, 2 };\nfor (int i = 0; i < a.Length; i++) {\n    Console.WriteLine(a[i]);\n}\n',
    'double d = 1.5;\nint n = (int) d;\nConsole.WriteLine(n);\n',
    "char c = 'A';\nConsole.WriteLine(c);\n",
    'string s = "if (x = 5) { ( "; // { (\nConsole.WriteLine(s);\n',
    'bool ok = true;\nConsole.WriteLine(ok);\n',
    'class Program {\n    static void Main(string[] args) {\n        Console.WriteLine("Hi");\n    }\n}\n',
])
def test_correct_code_gets_no_false_alarm(code, analyze):
    assert analyze(code) == []


def test_public_class_may_have_any_name(analyze):
    assert analyze("public class Student { }\n") == []


def test_explanation_uses_the_students_own_code(analyze):
    [result] = analyze("int price = 9.99;\n")
    assert "double price = 9.99;" in result["diagnosis"]["fix_en"]
    assert [step["rule_id"] for step in result["trace"]] == ["ISSUE_05", "CS_009.1", "CS_009.2"]


@pytest.mark.parametrize("code, expected", [
    ('int age = "20";\n', '"20"'),
    ('console.WriteLine("Hi");\n', "console"),
    ('Console.writeline("Hi");\n', "writeline"),
    ('int age = 18;\nif (age = 20) {\n    Console.WriteLine("Adult");\n}\n', "age = 20"),
    ("Console.WriteLine(name);\n", "name"),
    ("int price = 9.99;\n", "9.99"),
    ("string s = 'Hello';\n", ""),  # The compiler points at the literal without a range.
    ("int age = 20;\nConsole.WriteLine(age)\n", ""),  # Missing ;: nothing to underline.
])
def test_position_covers_the_mistake(code, expected, analyze):
    [result] = analyze(code)
    assert code[result["start"]:result["end"]] == expected
    assert code[:result["start"]].count("\n") == result["line"] - 1


@pytest.mark.parametrize("code, correct", [
    ('console.WriteLine("Hi");\n', "Console"),
    ('Console.writeline("Hi");\n', "WriteLine"),
    ('Console.WRITELINE("Hi");\n', "WriteLine"),
    ("int Age = 20;\nConsole.WriteLine(age);\n", "Age"),
])
def test_wrong_capital_letters(code, correct, analyze):
    results = analyze(code)
    assert diagnoses(results) == ["CS_005"]
    assert results[0]["facts"].get("correct_name") == correct
    assert results[0]["facts"]["wrong_capitals"] is True


@pytest.mark.parametrize("code, diagnosis, wrong_capitals", [
    ('Console.PrintLine("Hi");\n', None, False),
    ("Console.WriteLine(name);\n", "CS_006", False),
])
def test_a_name_that_is_not_just_wrong_capitals(code, diagnosis, wrong_capitals, analyze):
    results = analyze(code)
    assert diagnoses(results) == [diagnosis]
    assert results[0]["facts"]["wrong_capitals"] is wrong_capitals


def test_text_in_single_quotes_shows_what_was_written(analyze):
    [result] = analyze("string s = 'Hello';\n")
    assert result["diagnosis"]["id"] == "CS_004"
    assert result["facts"]["written"] == "'Hello'"
    assert "'Hello'" in result["diagnosis"]["cause_en"]


def test_missing_semicolon_reported_as_comma_expected_is_explained_and_fixed(analyze):
    code = "int age = 20\nConsole.WriteLine(age);\n"
    [result] = analyze(code)
    assert result["diagnosis"]["id"] == "CS_001"
    [edit] = result["fix"]["edits"]
    fixed = code[:edit["start"]] + edit["text"] + code[edit["end"]:]
    assert fixed == "int age = 20;\nConsole.WriteLine(age);\n"
    assert analyze(fixed) == []


def test_error_without_a_rule_shows_only_the_compiler_message(analyze):
    [result] = analyze('Console.PrintLine("Hi");\n')
    assert result["diagnosis"] is None
    assert result["fix"] is None
    assert result["message"] == "'Console' does not contain a definition for 'PrintLine'"
    assert result["facts"]["error_code"] == "CS0117"
