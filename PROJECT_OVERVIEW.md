# C# Error Expert — Project Overview

## 1. Objective of the project

**C# Error Expert** is a web-based expert system that detects and explains common C# programming
mistakes made by beginners.

Its main objective is to act like a programming tutor:

- Analyze the student's C# code with the real C# compiler (Roslyn).
- Extract facts (symptoms) from compiler errors and code context.
- Apply IF–THEN rules to reach a diagnosis and teaching advice.
- Explain the **cause** and **fix** in Khmer and English.
- Show the reasoning steps so the student can see how the system decided.
- Offer a safe automatic fix when the repair is simple and certain.
- Provide lessons, examples, a PDF textbook, and saved analysis history.

The system is **rule-based and data-driven**. Knowledge is stored in JSON files, not hard-coded in the
engine, so new mistakes and lessons can be added by editing those files.

**Safety principle:** student code is only analyzed in memory. It is never executed, and no API
endpoint runs user code.

---

## 2. Problem statement

Beginner C# students often see compiler messages such as:

> `'Console' does not contain a definition for 'PrintLine'`

These messages are in English, use compiler terminology, and do not explain:

- what the student did wrong,
- why it is wrong,
- how to fix it,
- which lesson they should review.

The same compiler message can also have different causes depending on context. Teachers repeat the
same explanations many times, and students may not have a teacher available while practicing.

Existing compiler tools mostly report errors; they do not provide localized, rule-based tutoring with
explainable reasoning.

---

## 3. Goal

### General goal

Build an explainable expert system that diagnoses common C# mistakes, teaches the cause and fix in
Khmer/English, and supports the student with lessons and examples.

### Specific goals

1. **Analyze code safely** using the real Roslyn compiler without executing user code.
2. **Diagnose mistakes with rules:** facts → issue → diagnosis → category/advice.
3. **Explain the solution:** cause, fix, wrong/correct code, and automatic edit when possible.
4. **Handle unknown errors:** when no rule matches, ask for more evidence and show examples.
5. **Provide learning material:** C# lessons and topics, Common Mistakes, and the PDF book.
6. **Keep history:** save, reopen, rename, and delete analyses.
7. **Support two languages:** Khmer and English.
8. **Be deployable:** Docker backend on Render and Vite frontend on Vercel.

### Current v1 status

The current repository contains:

- All 7 lessons: Basics, Variables, Operators, Conditions, Loops, Arrays and Strings, Methods
  (19 topics in total).
- 46 diagnosed mistakes: `CS_001`–`CS_046`.
- 20 base facts in `facts.json` plus 4 derived facts (`issue`, `diagnosis`, `category`, `advice`).
- 130 rules: 38 shared rules (`ISSUE_01`–`ISSUE_38`) and 92 entry rules.
- 6 categories: syntax, variable, data_type, operator, method, control_flow.
- 15 evidence questions and 46 symptom examples in `questions.json`.
- 9 example programs in `examples.json`.
- All lessons, entries, and shared rules are `draft` until reviewed and approved.

---

## 4. System structure

```text
java-detect-errors/
├── backend/                          Flask API + knowledge base + C# analyzer
│   ├── analyzer/
│   │   ├── Analyzer.csproj           .NET 10 console program, references Roslyn
│   │   └── Program.cs                Compiles code in memory, prints facts JSON + fixes
│   ├── pedes/
│   │   ├── __init__.py               Flask app factory, API routes, CORS, validation
│   │   ├── analysis.py               Runs extraction → inference → explanation/evidence
│   │   ├── extractor.py              Builds/runs Analyzer.dll safely as a subprocess
│   │   ├── engine.py                 Forward-chaining inference engine
│   │   ├── conditions.py             Rule condition language (==, in, not, ranges, fact refs)
│   │   ├── knowledge.py              Loads/validates JSON knowledge into SQLite
│   │   ├── evidence.py               Builds questions + symptom examples for unknown errors
│   │   └── history.py                Saved analyses in SQLite
│   ├── knowledge/                    Editable source of truth (JSON)
│   │   ├── lessons/                  Lesson files (1-basics.json; 2–7 planned)
│   │   ├── entries/                  One file per mistake: CS_001.json … CS_009.json
│   │   ├── shared_rules.json         Rules from facts → issue
│   │   ├── facts.json                Every fact name and meaning
│   │   ├── questions.json            Missing-evidence questions + symptom examples
│   │   ├── categories.json           Mistake categories
│   │   ├── examples.json             Example programs for the editor menu
│   │   └── error-list.md             Knowledge base overview and remaining lessons
│   ├── tests/                        pytest tests (engine, API, knowledge, evidence)
│   ├── app.py                        Entry point; reads hosting environment variables
│   ├── requirements.txt              Flask, Gunicorn, pytest
│   ├── Dockerfile                    Python 3.13 + .NET 10 SDK image for Render
│   └── .dockerignore
├── frontend/                         React + Vite single-page app
│   ├── public/
│   │   ├── CSharpNotesForProfessionals.pdf   Course PDF
│   │   └── favicon.jpg
│   ├── src/
│   │   ├── app/                      App shell, top bar, page routing, global styles
│   │   ├── features/
│   │   │   ├── code/                 Editor workspace, toolbar, draft, backend status
│   │   │   ├── problems/             Diagnosis panel, reasoning, evidence request
│   │   │   ├── lessons/              Lesson/topic/mistake browser
│   │   │   ├── book/                 C# Lesson PDF reader (pdf.js)
│   │   │   └── history/              Saved analyses page
│   │   └── shared/                   CodeMirror editor, i18n, UI controls, theme, request
│   ├── vercel.json                   Vercel Vite build configuration
│   ├── vite.config.js                Dev server + /api proxy to port 5001
│   └── package.json
├── README.md
└── PROJECT_OVERVIEW.md
```

---

## 5. System flow

### 5.1 Startup flow

1. Flask starts through `backend/app.py`.
2. `config_from_env()` reads optional hosting settings (`DATABASE`, `CORS_ORIGINS`,
   `TRUSTED_HOSTS`, `ALLOW_DRAFT`).
3. `knowledge.load()` reads every JSON file in `backend/knowledge/`, validates it, and rebuilds the
   knowledge tables in SQLite.
4. `history.prepare()` creates the `analyses` table if it does not exist.
5. The frontend calls `/api/health` to show whether the backend is online.

### 5.2 Main analysis flow

```text
Student writes C# code
        │
        ▼
Frontend POST /api/analyze  { code, evidence? }
        │
        ▼
Flask validates request
        │
        ▼
extractor.py → backend/analyzer (Roslyn)
        │  Compiles in memory, never executes code
        │  Returns per problem: line, start, end, message, facts, fix?
        ▼
engine.py forward-chaining
        │  facts → issue → diagnosis → category/advice
        │  Records trace: rule_id, matched facts, added facts
        ▼
analysis.py
        ├─ diagnosis found → explanation (km/en) + fix + trace
        └─ no diagnosis  → evidence.py builds request:
                             questions (missing facts) + symptom examples
        │
        ▼
Frontend DiagnosisPanel
        ├─ error card, compiler message (localized if Khmer), cause, fix, diff
        ├─ Apply fix (CodeMirror edits) and View lesson
        ├─ Explainable reasoning steps
        └─ If no rule: choose an example or answer questions
                │
                ▼
        Send evidence → POST /api/analyze again with same code
                │
                ▼
        Rules run again; if they match, the diagnosis card appears
```

### 5.3 Evidence flow for unknown errors

- If an error has no diagnosis, the backend returns a `request`:
  - `questions`: facts that near-matching rules still need, with examples.
  - `symptoms`: common mistakes with wrong and corrected code examples.
- The student picks an example or answers a question.
- The app sends those facts as `evidence` to `/api/analyze`.
- If the evidence contains `issue`, shared `issue` rules are skipped so the student's symptom is
  trusted; entry rules then infer the diagnosis.
- Evidence is cleared when the code is edited.

### 5.4 Other pages

- **Lessons page:** `GET /api/rules` returns lessons, topics, categories, entries, and rules. Each
  mistake's `broken_code` is analyzed to show the live diagnosis and reasoning.
- **C# Lesson page:** reads `CSharpNotesForProfessionals.pdf` in the browser with `pdfjs-dist`; page
  and zoom controls work client-side.
- **History page:** saves an analysis (`POST /api/history`), lists newest 100, reopens, renames, and
  deletes saved programs.
- **Theme mode:** Light/Dark switch in the top bar applies to the whole app using CSS tokens; the
  choice is stored in `localStorage`. In dark mode the PDF canvas uses a CSS invert filter.

### 5.5 API endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Backend health/status |
| POST | `/api/analyze` | Analyze code; optional `evidence`; returns results, diagnoses, fixes, evidence requests |
| GET | `/api/rules` | Lessons, topics, categories, entries, rules |
| GET | `/api/examples` | Example programs |
| POST | `/api/history` | Analyze and save an analysis |
| GET | `/api/history` | List newest 100 saved analyses |
| GET | `/api/history/<id>` | Get one saved analysis |
| PATCH | `/api/history/<id>` | Rename saved analysis |
| DELETE | `/api/history/<id>` | Delete saved analysis |

---

## 6. Technology stack

| Area | Technology |
|---|---|
| Backend language | Python 3.13 |
| Web framework | Flask 3.1 |
| Production server | Gunicorn |
| C# analysis | C# / .NET 10 SDK, Roslyn (`Microsoft.CodeAnalysis`, `Microsoft.CodeAnalysis.CSharp`) |
| Database | SQLite (`sqlite3`, standard library) |
| Backend tests | pytest |
| Frontend | React 19, Vite 8 |
| Code editor | CodeMirror 6 (C# mode, autocomplete, errors, fixes) |
| Languages / i18n | i18next + react-i18next (Khmer `km`, English `en`) |
| PDF reader | pdfjs-dist 6 |
| Linting | oxlint |
| Backend hosting | Render (Docker: Python 3.13 + .NET 10 SDK, prebuilt analyzer) |
| Frontend hosting | Vercel (static Vite build) |

No external database server, AI model, or code-execution service is used.

---

## 7. Important layers

| Layer | Files | Responsibility |
|---|---|---|
| Presentation / UI | `frontend/src/features/*`, `app/*` | Editor, diagnosis panel, lessons, PDF reader, history, theme, language |
| Frontend services | `shared/request.js`, `shared/storage.js`, `shared/theme.js`, `shared/i18n/*` | API base URL, localStorage, theme tokens, translations, compiler message localization |
| API layer | `backend/pedes/__init__.py` | Routes, request/evidence validation, CORS, error responses |
| Orchestration | `backend/pedes/analysis.py` | Extract → infer → explain, fix attachment, evidence request, history English fill |
| Evidence extraction | `backend/analyzer/Program.cs`, `backend/pedes/extractor.py` | Roslyn diagnostics → facts, positions, optional safe text edits; builds and runs analyzer |
| Inference | `backend/pedes/engine.py`, `backend/pedes/conditions.py` | Forward chaining, conflict resolution by priority/specificity, trace, condition language |
| Evidence requests | `backend/pedes/evidence.py`, `knowledge/questions.json` | Missing-fact questions + symptom examples when no rule matches |
| Knowledge management | `backend/pedes/knowledge.py`, `backend/knowledge/*.json` | JSON validation, loading into SQLite, lookup functions |
| Persistence | SQLite via `knowledge.py` and `history.py` | Rebuilt knowledge tables + permanent saved analyses table |
| Deployment | `backend/Dockerfile`, `frontend/vercel.json`, `README.md` | Render backend container and Vercel frontend build |

### Rule engine behavior

- A rule fires only when **all** its conditions hold.
- Missing facts never match (not even `not`).
- Order: higher **priority** first; if equal, the rule with **more conditions** (more specific) wins.
- Equal-strength rules that disagree cause `conflict`.
- Trace records each firing, so the frontend can explain the reasoning.

### Knowledge model relationships (logical)

```text
facts ──used by──> rule.conditions ──fires──> issue / diagnosis / category / advice
rule.adds ──can be used by──> next rule.conditions
shared rule: error_code + facts → issue
entry rule 1: issue + extra facts → diagnosis (CS_###)
entry rule 2: diagnosis → category + advice
entry.rules + cause/fix texts → explanation for the student
questions.json symptom evidence → shared/entry rules → diagnosis
```

---

## 8. Database design

SQLite file:

- Local: `backend/instance/pedes.sqlite3`
- Render with disk: `/var/data/pedes.sqlite3` (set `DATABASE`)

There are two logical groups of tables in the same file.

### 8.1 Knowledge tables (rebuilt from JSON at every startup)

| Table | Columns | Notes |
|---|---|---|
| `lessons` | `id` TEXT PK, `number` INTEGER UNIQUE NOT NULL, `content` TEXT (JSON) | About fields: id, number, name, name_km, status |
| `topics` | `id` TEXT PK, `lesson` TEXT FK → `lessons.id`, `content` TEXT (JSON) | Topic fields + full C# `program` |
| `categories` | `id` TEXT PK, `name` TEXT, `name_km` TEXT | 6 categories |
| `entries` | `id` TEXT PK, `lesson` TEXT FK → `lessons.id`, `category` TEXT FK → `categories.id`, `status` TEXT, `content` TEXT (JSON) | Full mistake entry |
| `rules` | `rule_id` TEXT PK, `entry_id` TEXT FK → `entries.id` (nullable), `status` TEXT, `priority` INTEGER, `conditions` TEXT (JSON), `adds` TEXT (JSON) | Shared rules have `entry_id = NULL` |
| `facts` | `name` TEXT PK | Every fact name available to rules |

Foreign keys are enabled with `PRAGMA foreign_keys = ON`.

Content JSON inside `lessons`/`topics`/`entries` stores the original knowledge fields, including
bilingual names/texts.

### 8.2 History table (persistent)

| Table | Columns | Notes |
|---|---|---|
| `analyses` | `id` INTEGER PK AUTOINCREMENT, `created_at` TEXT (UTC ISO), `code` TEXT, `results` TEXT (JSON), `name` TEXT DEFAULT `''` | Created once by `history.prepare()`; stores result snapshots |

History rows store the full result JSON at save time, so later rule changes do not change old saved
analyses. History has **no foreign keys** to knowledge tables; it is independent.

### 8.3 Relationships

```text
lessons 1 ──────< topics          (topics.lesson → lessons.id)
lessons 1 ──────< entries         (entries.lesson → lessons.id)
categories 1 ───< entries         (entries.category → categories.id)
entries 1 ──────< rules           (rules.entry_id → entries.id, nullable for shared rules)
facts             (standalone list of available fact names)
analyses          (standalone saved history, no FK)
```

Relationship summary:

- One lesson has many topics.
- One lesson has many mistake entries.
- One category has many mistake entries.
- One entry owns many rules; shared rules belong to no entry (`entry_id` is NULL).
- Rules reference facts by name in JSON (`conditions` and `adds`), not by a foreign key.
- Each entry's rules connect to its diagnosis through the `diagnosis` fact value (`CS_###`).
- `questions.json` is not stored in SQLite; it is read as a JSON guide for questions and examples.

### 8.4 Example data flow through the database

1. Startup: JSON → `knowledge.load()` → SQLite knowledge tables.
2. API reads: `knowledge.rules()`, `entries()`, `lessons()`, `topics()`, `categories()` from SQLite.
3. Analysis: analyzer facts are passed to `engine.infer()` with rules loaded from SQLite. Inference
   results are not written to the knowledge tables.
4. Save: full code + results JSON → `analyses` table.
5. Next restart/redeploy: knowledge tables are rebuilt from JSON; `analyses` stays intact (especially
   with a persistent Render disk).

---

## 9. Deployment architecture

```text
Browser
  │
  ├── Frontend: Vercel (React/Vite static site, PDF/favicon public files)
  │       │  fetch VITE_API_URL + /api/...
  │       ▼
  └── Backend: Render Docker Web Service
          Python 3.13 + Flask + Gunicorn
          .NET 10 SDK + Roslyn analyzer (prebuilt in image)
          SQLite knowledge tables (rebuilt at startup, from JSON)
          SQLite analyses history (persistent only with Render disk + DATABASE)
```

Important hosting variables:

- Render: `CORS_ORIGINS`, `ALLOW_DRAFT`, optional `DATABASE`, optional `TRUSTED_HOSTS`;
  `RENDER_EXTERNAL_HOSTNAME` is used automatically.
- Vercel: `VITE_API_URL` (Render URL without `/api`).

---

## 10. Limitations and future work

- All 7 planned lessons are built, but their entries and rules still need review and approval before
  `ALLOW_DRAFT` is set to `False` in production.
- Analyzer currently reports compiler errors; runtime mistakes are not executed or diagnosed.
- Rules are deterministic; there is no machine learning or certainty factor.
- Draft entries/rules are used only while `ALLOW_DRAFT=True`.
- Saved history on Render free plan is lost on restart/redeploy unless a persistent disk is attached.
- Automatic fixes are offered only for safe mechanical repairs; other mistakes are explained in text.
