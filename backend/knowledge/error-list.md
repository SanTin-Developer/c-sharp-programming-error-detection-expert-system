# C# mistakes in the knowledge base

The first lesson is built: **Lesson 1 – C# Basics** (`basics`). The other lessons are still to be
ported from the Java version. Add each new mistake under its lesson with the next free `CS_###` ID.

## Lesson 1 – C# Basics

| ID | Topic | Mistake | Compiler output starts with |
|---|---|---|---|
| CS_001 | statements | Missing semicolon | `; expected` |
| CS_002 | statements | Missing closing brace | `} expected` |
| CS_003 | statements | Missing closing parenthesis | `) expected` |
| CS_004 | printing | Text in single quotes | `Too many characters in character literal` |
| CS_005 | statements | Wrong capital letters | `The name 'console' does not exist…` |
| CS_006 | program | Name not declared | `The name 'name' does not exist…` |
| CS_007 | variables | Text stored in a whole number | `Cannot implicitly convert type 'string' to 'int'` |
| CS_008 | variables | `=` instead of `==` in a condition | `Cannot implicitly convert type 'int' to 'bool'` |
| CS_009 | variables | Decimal number in a whole-number variable | `Cannot implicitly convert type 'double' to 'int'` |

## Still to port from Java

- Lesson 2 – Variables (Scanner input, `Console.ReadLine`/`int.Parse`, `const`, …)
- Lesson 3 – Operators (integer division, `%`, comparing text with `==` vs `Equals`, …)
- Lesson 4 – Conditions (`if`, `switch`, fall-through, …)
- Lesson 5 – Loops (`for`, `while`, `do`, off-by-one with `Length`, …)
- Lesson 6 – Arrays and strings (`int[]`, `string.Length`, `Substring`, printing arrays, …)
- Lesson 7 – Methods (parameters, `return`, overloading, …)
