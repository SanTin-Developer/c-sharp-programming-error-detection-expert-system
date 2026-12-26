# C# mistakes in the knowledge base

The knowledge base has 7 lessons, 19 topics and 46 mistakes (`CS_001`–`CS_046`).
Every entry and rule is still `draft` until it is reviewed and approved.

## Lesson 1 – C# Basics (`basics`)

| ID | Topic | Mistake | Compiler output starts with |
|---|---|---|---|
| CS_001 | statements | Missing semicolon | `; expected` |
| CS_002 | statements | Missing closing brace | `} expected` |
| CS_003 | statements | Missing closing parenthesis | `) expected` |
| CS_004 | printing | Text in single quotes | `Too many characters in character literal` |
| CS_005 | statements | Wrong capital letters | `The name 'console' does not exist in the current context` |
| CS_006 | program | Name not declared | `The name 'name' does not exist in the current context` |
| CS_007 | variables | Text stored in a whole number | `Cannot implicitly convert type 'string' to 'int'` |
| CS_008 | variables | = instead of == in a condition | `Cannot implicitly convert type 'int' to 'bool'` |
| CS_009 | variables | Decimal number in a whole-number variable | `Cannot implicitly convert type 'double' to 'int'. An explicit conversion exists (are you missing a cast?)` |

## Lesson 2 – Variables (`variables`)

| ID | Topic | Mistake | Compiler output starts with |
|---|---|---|---|
| CS_010 | declaring | Const without a value | `A const field requires a value to be provided` |
| CS_011 | declaring | Duplicate local variable | `A local variable or function named 'age' is already defined in this scope` |
| CS_012 | input | Console input used as a decimal number | `Cannot implicitly convert type 'string' to 'double'` |
| CS_013 | declaring | Number stored in a string variable | `Cannot implicitly convert type 'int' to 'string'` |
| CS_014 | declaring | Number stored in a bool variable | `Cannot implicitly convert type 'int' to 'bool'` |
| CS_015 | declaring | Text stored in a char variable | `Cannot implicitly convert type 'string' to 'char'` |

## Lesson 3 – Operators (`operators`)

| ID | Topic | Mistake | Compiler output starts with |
|---|---|---|---|
| CS_016 | arithmetic | Division by zero | `Division by constant zero` |
| CS_017 | comparison_logic | && with numbers | `Operator '&&' cannot be applied to operands of type 'int' and 'int'` |
| CS_018 | comparison_logic | Chained comparison | `Operator '>' cannot be applied to operands of type 'bool' and 'int'` |
| CS_019 | arithmetic | Modulo with text | `Operator '%' cannot be applied to operands of type 'int' and 'string'` |
| CS_020 | expressions | Expression used as a statement | `Only assignment, call, increment, decrement, await, and new object expressions can be used as a statement` |
| CS_021 | expressions | Assigning to a number | `The left-hand side of an assignment must be a variable, property or indexer` |

## Lesson 4 – Conditions (`conditions`)

| ID | Topic | Mistake | Compiler output starts with |
|---|---|---|---|
| CS_022 | if-else | Number used as a condition | `Cannot implicitly convert type 'int' to 'bool'` |
| CS_023 | if-else | Text used as a condition | `Cannot implicitly convert type 'string' to 'bool'` |
| CS_024 | switch | Duplicate switch case | `The switch statement contains multiple cases with the label value '1'` |
| CS_025 | switch | Missing break in switch | `Control cannot fall through from one case label ('case 1:') to another` |
| CS_026 | if-else | Comparing number with text | `Operator '==' cannot be applied to operands of type 'int' and 'string'` |
| CS_027 | if-else | ! on a number | `Operator '!' cannot be applied to operand of type 'int'` |

## Lesson 5 – Loops (`loops`)

| ID | Topic | Mistake | Compiler output starts with |
|---|---|---|---|
| CS_028 | jumps | break outside a loop | `No enclosing loop out of which to break or continue` |
| CS_029 | foreach | foreach over a number | `foreach statement cannot operate on variables of type 'int' because 'int' does not contain a public instance or extension definition for 'GetEnumerator'` |
| CS_030 | foreach | Changing a foreach variable | `Cannot assign to 'n' because it is a 'foreach iteration variable'` |
| CS_031 | foreach | foreach variable has wrong type | `Cannot convert type 'string' to 'int'` |
| CS_032 | for-while | Loop variable declared again inside loop | `A local or parameter named 'i' cannot be declared in this scope because that name is used in an enclosing local scope to define a local or parameter` |
| CS_033 | jumps | goto to a missing label | `No such label 'Missing' within the scope of the goto statement` |

## Lesson 6 – Arrays and Strings (`arrays-strings`)

| ID | Topic | Mistake | Compiler output starts with |
|---|---|---|---|
| CS_034 | arrays | Wrong type in an int array | `Cannot implicitly convert type 'string' to 'int'` |
| CS_035 | arrays | Array size does not match its values | `An array initializer of length '2' is expected` |
| CS_036 | strings | Changing a character in a string | `Property or indexer 'string.this[int]' cannot be assigned to -- it is read only` |
| CS_037 | strings | Length called like a method | `Non-invocable member 'string.Length' cannot be used like a method.` |
| CS_038 | arrays | Array index written as text | `Cannot implicitly convert type 'string' to 'int'` |
| CS_039 | arrays | Array without size or values | `Array creation must have array size or array initializer` |

## Lesson 7 – Methods (`methods`)

| ID | Topic | Mistake | Compiler output starts with |
|---|---|---|---|
| CS_040 | defining | Not all paths return a value | `'GetNumber(bool)': not all code paths return a value` |
| CS_041 | defining | void method returns a value | `Since 'SayHi()' returns void, a return keyword must not be followed by an object expression` |
| CS_042 | parameters | Missing argument in method call | `There is no argument given that corresponds to the required parameter 'name' of 'Hello(string)'` |
| CS_043 | parameters | Wrong argument type | `Argument 1: cannot convert from 'string' to 'int'` |
| CS_044 | defining | return without a value | `An object of a type convertible to 'int' is required` |
| CS_045 | defining | Method returns the wrong type | `Cannot implicitly convert type 'string' to 'int'` |
| CS_046 | parameters | Optional parameter before required one | `Optional parameters must appear after all required parameters` |
