# C# Error Expert

An expert system that detects and explains C# programming errors. It teaches C# lessons 1–7
(Basics, Variables, Operators, Conditions, Loops, Arrays and Strings, Methods) and explains common
beginner mistakes in C# code, in Khmer or English, using IF-THEN rules. It is an academic prototype,
not a replacement for a compiler.

The student writes code in the editor (or opens an example) and presses **វិភាគកូដ** (Analyze Code).
The real C# compiler (Roslyn, through the Flask backend) reports its diagnostics. The expert system
matches them against its rules and shows, for the selected error: error code, category, line,
compiler message, cause (មូលហេតុ), how to fix it (វិធីកែ) with a before/after diff, the rules that
concluded it, and buttons to apply the fix (អនុវត្តការកែ) or open the lesson (មើលមេរៀន). If no rule
matches an error, its compiler message is shown with a note that no rule exists for it yet.

**The student's code is only analyzed, never executed.** The analyzer compiles in memory with
Roslyn to get diagnostics and does not emit a program, and the backend has no endpoint that runs
code. Do not add code execution without a real sandbox.

## Documentation

- English overview: [`PROJECT_OVERVIEW.md`](PROJECT_OVERVIEW.md)
- Khmer overview: [`PROJECT_OVERVIEW_KH.md`](PROJECT_OVERVIEW_KH.md)

For a short overview of the objective, problem, structure, flow, layers and database, see these
documents.

The knowledge base covers all 7 lessons: 19 topics and 46 mistakes (`CS_001`–`CS_046`) with 130
rules, 20 facts and 46 symptom examples. All entries and rules are still marked `draft`; see
`backend/knowledge/error-list.md`.

## Requirements

- .NET SDK 10 (`dotnet --version` should say 10.x). It includes Roslyn, the C# compiler the analyzer
  uses. If `dotnet` is not on `PATH`, set `PEDES_DOTNET` to the full path of `dotnet.exe`.
- Python 3.13
- Node.js 22.12 or newer

## Install (once)

    cd backend
    python3.13 -m venv .venv
    .venv/bin/pip install -r requirements.txt
    cd ../frontend
    npm install

On Windows, use `.venv\Scripts\` instead of `.venv/bin/`.

## Run (two terminals)

    cd backend && .venv/bin/python app.py
    cd frontend && npm run dev

Open the address that Vite prints, usually http://localhost:5173.

## Deploy (Render backend + Vercel frontend)

### 1. Backend on Render

The backend runs the Python 3.13 Flask app and the .NET 10 Roslyn analyzer, so it uses
`backend/Dockerfile` (the image installs both and builds the analyzer in advance).

1. On [Render](https://render.com), choose **New → Web Service** and connect this GitHub repository.
2. Set **Runtime** to Docker, **Root Directory** to `backend` and **Dockerfile Path** to `./Dockerfile`.
3. Set the **Health Check Path** to `/api/health`.
4. Add environment variables:
   - `CORS_ORIGINS` = your Vercel address, for example `https://your-app.vercel.app`
     (comma-separated if you also use preview or custom domains).
   - `ALLOW_DRAFT` = `true` while the starter rules are still draft; set it to `false` once every
     entry and rule is approved.
   - Optional history persistence: on a paid instance with a disk mounted at `/var/data`, set
     `DATABASE` = `/var/data/pedes.sqlite3`. Without a disk, saved history is lost when Render
     redeploys or restarts the free service.
   - A custom backend domain also needs to be in `TRUSTED_HOSTS` (comma-separated). Render's own
     `.onrender.com` hostname is added automatically from `RENDER_EXTERNAL_HOSTNAME`.
5. Choose the free plan if you like, then **Create Web Service**. The first page load on a free
   instance may be slow while the service wakes up. Copy its address, for example
   `https://csharp-error-expert-api.onrender.com`, and check `/api/health`.

### 2. Frontend on Vercel

1. On [Vercel](https://vercel.com), choose **Add New → Project** and import this repository.
2. Set **Root Directory** to `frontend`; Vercel reads `frontend/vercel.json` and uses Vite with
   output directory `dist`.
3. Add the environment variable `VITE_API_URL` = the Render backend address (no `/api` at the end),
   for example `https://csharp-error-expert-api.onrender.com`.
4. Click **Deploy**. The PDF in `frontend/public/` is served by Vercel with the rest of the site.
5. Copy the production Vercel address into the backend's `CORS_ORIGINS` on Render (step 1.4) and
   redeploy the backend if you created it before Vercel finished.

For local development leave `VITE_API_URL` unset: Vite proxies `/api` to `http://127.0.0.1:5001`.

## Test

    cd backend && .venv/bin/python -m pytest
    cd frontend && npm run lint

The first test run builds the analyzer with `dotnet build` (a few seconds). The build is cached in
`backend/analyzer/build/` and rebuilt only when its source changes.

## How it works

1. `backend/analyzer/` is a small C# program that uses Roslyn. It reads the student's code and treats
   it as a .NET 10 console program: top-level statements with implicit `using`s (`System`,
   `System.Collections.Generic`, `System.IO`, `System.Linq`, `System.Threading.Tasks`). It prints the
   *facts* of each error the compiler reports, for example `error_code = CS1002` or
   `found_type = string`. For mistakes with a mechanical repair it also returns a `fix`: text edits
   in the student's own code with the touched line before and after. It never compiles to a file and
   never executes anything.
2. `backend/pedes/engine.py` fires rules on those facts: facts → issue → diagnosis → advice. It runs
   once per error or observation. When two rules disagree, the one with the higher priority wins,
   then the one with more conditions, so a specific rule can stand in front of a general one.
3. `backend/pedes/analysis.py` turns each diagnosis into an explanation in Khmer and English and
   keeps the fix only when a rule matched. An observation that no rule matches is normal code and is
   not shown.
4. `backend/pedes/history.py` saves an analysis in `backend/instance/pedes.sqlite3` when the student
   asks for it.
5. `frontend/` is the code editor and diagnosis panel. The editor is CodeMirror 6 with C# syntax
   highlighting, line numbers, a red left bar on error lines, and Ctrl+Space suggestions (C# snippets
   such as `cw`, `fori`, `foreach`, the student's own names, and members after a dot). The status
   line under the editor shows line/column, `.NET / C#`, and the real backend connection state from
   `GET /api/health`.

## Frontend layout

- Desktop: two columns, editor 60% and diagnosis 40%. Small screens stack the editor above the
  diagnosis panel.
- Diagnosis panel states: empty (short how-to steps), loading, no errors, errors (a selected card
  and compact rows for the others), backend offline (with how to start the backend), and other
  request errors.
- Clicking another error selects it, expands it into the card and moves the editor to its line.
- Design tokens live in `frontend/src/shared/styles/base.css`: background `#151a28`, panels
  `#1b2133`, borders `#2b3249`, text `#e6e9f5`, accent `#8b7cf6`, error `#ff9daa`, success
  `#7fd8b0`; Noto Sans Khmer for UI and JetBrains Mono for code; 8px spacing grid and 12px panels.

`frontend/src/` is grouped by feature:

The **C# Lesson** tab opens the course PDF (`frontend/public/CSharpNotesForProfessionals.pdf`) in the
app. It has page and zoom controls, and the left and right arrow keys turn the page. The top bar has a
Light/Dark theme switch that changes every page; the chosen theme is remembered in the browser.

| Folder | What is in it |
|---|---|
| `app/` | Top bar, language choice and which page is open |
| `features/code/` | The workspace: toolbar, status line, examples, draft, backend health, C# editor |
| `features/problems/` | Checking the code: `useAnalysis`, diagnosis panel, other errors, reasoning steps |
| `features/lessons/` | The Lessons page: topics with examples to try, and the mistakes of each lesson |
| `features/book/` | The C# Lesson page: the course PDF with page and zoom controls |
| `features/history/` | The History page: saved programs, names, delete and undo |
| `shared/` | What several features use: editor, dropdowns and other controls, i18n, common styles |

- `@/` means `frontend/src/`.
- A feature uses another one only through its `index.js`, for example
  `import { DiagnosisPanel, listItems } from '@/features/problems'`.
- `shared/` never uses a feature.

`npm run lint` reports code that breaks these rules. For a new page, also add it to
`app/usePage.js` and `app/App.jsx`.

## API

| Request | Result |
|---|---|
| `GET /api/health` | `{"status": "ok", "engine": "Roslyn", "framework": ".NET / C#"}`; the editor uses it for the real backend connection state |
| `POST /api/analyze` with `{"code": "...", "evidence": {...}}` | Problems found, nothing saved. `evidence` is optional: facts the student confirmed in the app. Each result has `line`, `start`, `end`, `message`, `facts`, `trace`, `status`, `diagnosis` (or null), `fix` (or null) and, when there is no diagnosis, `request` (see below) |
| `POST /api/history` with `{"code": "...", "name": "..."}` | The same, and saves the analysis. The name is optional |
| `PATCH /api/history/<id>` with `{"name": "..."}` | Renames it |
| `GET /api/history` | The newest 100 analyses, without their code |
| `GET /api/history/<id>` | One saved analysis with its code and results |
| `DELETE /api/history/<id>` | Deletes it |
| `GET /api/rules` | Lessons, topics, categories, entries and rules of the knowledge base |
| `GET /api/examples` | Example programs for the editor |

A result's `fix` is `{"edits": [{"start": ..., "end": ..., "text": "..."}], "before": "...", "after": "..."}`.
The edits are offsets into the student's code; `before` and `after` are the touched line for the diff.
There is no endpoint that runs code.

When no rule diagnoses an error, its `request` has `questions` (facts a rule still needs, from
`knowledge/questions.json`) and `symptoms` (common mistakes with their wrong and correct example code).
The student picks an example or answers a question, and the app sends those facts back as `evidence`
to analyze again. If the student names the symptom (`issue`), that evidence is used instead of the
compiler error code. For example, `Console.PrintLine("Hi");` has no rule, but choosing the "Missing
semicolon" example as evidence diagnoses `CS_001`.

An error answer is `{"error": "<code>"}`. The app shows the text for that code from `errors` in its
language files.

## Languages

The app uses [react-i18next](https://react.i18next.com). Its own text is in
`frontend/src/shared/i18n/km.json` and `en.json`; give both files the same keys (English may have
`_one` plural forms that Khmer does not need). The explanations of mistakes are in the knowledge
base instead: fields ending in `_km` and `_en`, and `name` for the English name.

Compiler messages are translated to Khmer in `frontend/src/shared/i18n/compilerMessages.js`. Names,
types and symbols inside them stay exactly as the compiler wrote them (for example `'My'`), and
messages without a translation stay in English.

## Review and approve an entry

1. Open its file in `backend/knowledge/entries/`, or `lessons/` for a lesson. Check the Khmer and
   English text, the two code samples and the rules.
2. Write your name in `reviewer` and set `status` to `approved`.
3. Restart the backend and run the tests.

The rules in `shared_rules.json` have their own `status` and must be approved too. Draft rules are
used while `ALLOW_DRAFT` is `True` in `backend/pedes/__init__.py`; set it to `False` once everything
is approved. Everything in the starter knowledge base is still draft.

## Files of the knowledge base

Everything is in `backend/knowledge/`. The backend reads it at startup. If a file has a mistake, such
as a misspelled fact, the backend stops and says which file and why.

| File | What is in it |
|---|---|
| `lessons/` | One file per lesson, with its topics: definition, parts, example and output |
| `categories.json` | The kinds of error from the proposal: Syntax, Variable and so on |
| `entries/` | One file per mistake: its texts, code samples and rules |
| `shared_rules.json` | Rules that several entries build on |
| `facts.json` | Every fact a rule or text can use, with its meaning |
| `questions.json` | Questions for missing evidence and common examples shown when no rule matches |
| `error-list.md` | All lessons and mistakes in the knowledge base |

## Add or change a topic

A lesson's file has its `topics` in the order they are taught. Each topic has:

- `title_*` and `text_*`: the name, and a short definition in simple words.
- `parts`: pieces of code, each with what it means.
- `code`: the example, written as a complete C# program using top-level statements, the way
  `dotnet new console` writes it. No class or `Main` wrapper is added around it.
- `output`: what the example prints. Put what the user types between `[[` and `]]`. (The app does
  not execute examples; this text is shown in the lesson.)

Run the tests afterwards. They check every example with the compiler and that the system finds no
mistake in it. A lesson has `status` and `reviewer` like an entry.

## Write a condition

A rule fires when all its conditions hold. A condition is a value, or one or more tests:

| Condition | Holds when |
|---|---|
| `"operator": "=="` | the fact has this value |
| `"operator": {"in": ["<", "<="]}` | it is one of these |
| `"left_type": {"not": "int"}` | it has another value; a list works too |
| `"index_number": {"gte": 0, "lt": 10}` | it is a number in this range: `gt`, `gte`, `lt`, `lte` |
| `"left": {"is": {"fact": "right"}}` | it equals another fact; `not` and the number tests accept a fact too |
| `"middle": {"known": true}` | the analyzer found it, whatever it is |

A condition on a fact that is missing never holds, not even `not`.

## Add an error

1. Add it to `error-list.md` with the next free `CS_###` ID, under its lesson.
2. Analyze a sample in the app and look at the reasoning panel to see its facts. If nothing is shown,
   or no fact identifies the mistake, add a new fact to `Describe()` in
   `backend/analyzer/Program.cs` and list it in `facts.json`. If the mistake has a safe mechanical
   repair (such as inserting a missing `;`), add an edit to `BuildFix()` there too; otherwise the
   Apply fix button stays disabled and the text explanation is shown.
3. Copy a file in `entries/`, rename it to the new ID and fill in every field. `lesson` and `topic`
   are IDs from the files in `lessons/`. `sample` is the wrong code in one short line, for the list on
   the Lessons page. `compiler_output` is the start of the compiler's message; the tests check that
   the real message begins with it. `cause_km`, `cause_en`, `fix_km` and `fix_en` can use `{line}`
   and any fact, such as `{name}`. Write `{{` and `}}` for real braces.
4. Reuse a rule in `shared_rules.json` for the first step (facts → issue), add one, or go from the
   facts straight to the diagnosis when no other entry needs that step.
5. Run the tests. They check that the broken code gets only this diagnosis, the corrected code gets
   none, and that an offered fix really repairs the broken code. In `backend/tests/test_analysis.py`,
   add correct code that looks similar, so it is never marked wrong.
