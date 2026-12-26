# C# Error Expert --- ទិដ្ឋភាពទូទៅនៃគម្រោង

## 1. គោលបំណងនៃគម្រោង (Objective of the Project)

**C# Error Expert** គឺជាប្រព័ន្ធអ្នកជំនាញ (Expert System) ដែលដំណើរការលើ Web
Browser មានតួនាទីស្វែងរក និងពន្យល់អំពីកំហុសក្នុងការសរសេរកម្មវិធី C#
ដែលអ្នកចាប់ផ្តើមរៀនតែងតែជួបប្រទះ។

គោលបំណងសំខាន់របស់វាគឺដើរតួជាគ្រូបង្រៀនផ្នែកសរសេរកម្មវិធី (Programming Tutor)
ដោយមានសមត្ថភាព៖

-   វិភាគកូដ C# របស់សិស្សដោយប្រើ C# Compiler ពិតប្រាកដ (Roslyn)។
-   ទាញយកព័ត៌មាន ឬលក្ខណៈសម្គាល់ (Facts / Symptoms) ពីកំហុសរបស់ Compiler
    និងបរិបទនៃកូដ។
-   អនុវត្តច្បាប់ IF--THEN ដើម្បីធ្វើរោគវិនិច្ឆ័យ និងផ្តល់ដំបូន្មានក្នុងការរៀន។
-   ពន្យល់អំពីមូលហេតុ (Cause) និងវិធីដោះស្រាយ (Fix) ជាភាសាខ្មែរ និងភាសាអង់គ្លេស។
-   បង្ហាញជំហាននៃការគិត និងការសម្រេចចិត្ត (Reasoning Steps) ដើម្បីឱ្យសិស្សយល់ថា
    ហេតុអ្វីបានជាប្រព័ន្ធសម្រេចចិត្តបែបនោះ។
-   ផ្តល់ជម្រើសកែតម្រូវកូដដោយស្វ័យប្រវត្តិ នៅពេលដែលការកែប្រែនោះមានភាពងាយស្រួល
    និងច្បាស់លាស់។
-   ផ្តល់មេរៀន ឧទាហរណ៍ សៀវភៅមេរៀនជា PDF និងប្រវត្តិនៃការវិភាគដែលបានរក្សាទុក។

ប្រព័ន្ធនេះប្រើប្រាស់គោលការណ៍ **Rule-Based និង Data-Driven**។
ចំណេះដឹងត្រូវបានរក្សាទុកក្នុងឯកសារ JSON មិនមែនសរសេរបញ្ចូលដោយផ្ទាល់ទៅក្នុង Engine នោះទេ។
ដូច្នេះ អាចបន្ថែមកំហុសថ្មីៗ និងមេរៀនថ្មីៗបាន ដោយគ្រាន់តែកែប្រែឯកសារទាំងនោះ។

**គោលការណ៍សុវត្ថិភាព៖** កូដរបស់សិស្សត្រូវបានវិភាគតែនៅក្នុង Memory ប៉ុណ្ណោះ។
ប្រព័ន្ធមិនដំណើរការកូដរបស់អ្នកប្រើប្រាស់ឡើយ ហើយក៏មិនមាន API Endpoint
ណាមួយដែលអនុញ្ញាតឱ្យដំណើរការកូដអ្នកប្រើប្រាស់ដែរ។

------------------------------------------------------------------------

## 2. បញ្ហាដែលគម្រោងចង់ដោះស្រាយ (Problem Statement)

សិស្សដែលទើបចាប់ផ្តើមរៀន C# តែងតែជួបប្រទះសារកំហុសពី Compiler ដូចជា៖

> `'Console' does not contain a definition for 'PrintLine'`

សារកំហុសទាំងនេះសរសេរជាភាសាអង់គ្លេស និងប្រើពាក្យបច្ចេកទេសរបស់ Compiler
ដែលមិនបានពន្យល់ឱ្យច្បាស់អំពី៖

-   តើសិស្សបានធ្វើអ្វីខុស?
-   ហេតុអ្វីបានជាការសរសេរនោះខុស?
-   តើត្រូវកែប្រែវាយ៉ាងដូចម្តេច?
-   តើសិស្សគួរត្រឡប់ទៅរំលឹកមេរៀនណា?

សារកំហុសដូចគ្នាក៏អាចមានមូលហេតុខុសៗគ្នា អាស្រ័យលើបរិបទនៃកូដផងដែរ។
គ្រូបង្រៀនត្រូវចំណាយពេលពន្យល់បញ្ហាដដែលៗជាច្រើនដង
ហើយពេលខ្លះសិស្សមិនមានគ្រូនៅក្បែរដើម្បីជួយពន្យល់នៅពេលកំពុងអនុវត្តនោះទេ។

ឧបករណ៍ Compiler ដែលមានស្រាប់ភាគច្រើនគ្រាន់តែរាយការណ៍អំពីកំហុសប៉ុណ្ណោះ
ប៉ុន្តែមិនទាន់ផ្តល់នូវប្រព័ន្ធបង្រៀនដែលប្រើច្បាប់ (Rule-Based Tutoring)
មានការពន្យល់ជាភាសាក្នុងតំបន់ និងបង្ហាញហេតុផលនៃការសម្រេចចិត្តនៅឡើយទេ។

------------------------------------------------------------------------

## 3. គោលដៅនៃគម្រោង (Goal)

### គោលដៅទូទៅ (General Goal)

បង្កើតប្រព័ន្ធអ្នកជំនាញដែលអាចពន្យល់ពីរបៀបធ្វើការរបស់ខ្លួន (Explainable Expert System)
ដើម្បីធ្វើរោគវិនិច្ឆ័យកំហុសទូទៅក្នុងការសរសេរកម្មវិធី C# បង្រៀនអំពីមូលហេតុ
និងវិធីដោះស្រាយជាភាសាខ្មែរ និងអង់គ្លេស ព្រមទាំងជួយសិស្សតាមរយៈមេរៀន និងឧទាហរណ៍។

### គោលដៅជាក់លាក់ (Specific Goals)

1.  **វិភាគកូដដោយសុវត្ថិភាព៖** ប្រើប្រាស់ Roslyn Compiler ពិតប្រាកដ
    ដោយមិនដំណើរការកូដរបស់អ្នកប្រើប្រាស់។
2.  **ធ្វើរោគវិនិច្ឆ័យដោយប្រើច្បាប់៖** ដំណើរការតាមលំដាប់ Facts → Issue → Diagnosis
    → Category/Advice។
3.  **ពន្យល់ដំណោះស្រាយ៖** បង្ហាញមូលហេតុ វិធីកែតម្រូវ កូដដែលសរសេរខុស កូដដែលត្រឹមត្រូវ
    និងការកែប្រែដោយស្វ័យប្រវត្តិនៅពេលអាចធ្វើបាន។
4.  **ដោះស្រាយកំហុសដែលមិនស្គាល់៖** នៅពេលគ្មានច្បាប់ណាមួយត្រូវនឹងកំហុស
    ប្រព័ន្ធនឹងស្នើសុំភស្តុតាងបន្ថែម និងបង្ហាញឧទាហរណ៍។
5.  **ផ្តល់សម្ភារៈសិក្សា៖** មានមេរៀន C# ប្រធានបទផ្សេងៗ កំហុសដែលជួបញឹកញាប់ (Common
    Mistakes) និងសៀវភៅជា PDF។
6.  **រក្សាប្រវត្តិ៖** អាចរក្សាទុក បើកមើលឡើងវិញ ប្តូរឈ្មោះ និងលុបប្រវត្តិនៃការវិភាគ។
7.  **គាំទ្រពីរភាសា៖** ភាសាខ្មែរ និងភាសាអង់គ្លេស។
8.  **អាចដាក់ឱ្យប្រើប្រាស់បាន៖** Backend ប្រើ Docker ដាក់ឱ្យដំណើរការលើ Render និង
    Frontend ដាក់ឱ្យដំណើរការលើ Vercel។

### ស្ថានភាពបច្ចុប្បន្ននៃ Version 1 (Current v1 Status)

Repository បច្ចុប្បន្នមាន៖

-   មេរៀនទាំង 7៖ Basics, Variables, Operators, Conditions, Loops, Arrays and Strings, Methods
    (សរុប 19 ប្រធានបទ)។
-   កំហុសចំនួន 46 ដែលអាចធ្វើរោគវិនិច្ឆ័យបាន៖ `CS_001` ដល់ `CS_046`។
-   Facts មូលដ្ឋានចំនួន 20 ក្នុង `facts.json` និង Derived Facts ចំនួន 4 (`issue`,
    `diagnosis`, `category`, `advice`)។
-   Rules ចំនួន 130៖ Shared Rules ចំនួន 38 (`ISSUE_01` ដល់ `ISSUE_38`) និង Entry
    Rules ចំនួន 92។
-   ប្រភេទកំហុសចំនួន 6៖ `syntax`, `variable`, `data_type`, `operator`,
    `method`, `control_flow`។
-   សំណួររកភស្តុតាងចំនួន 15 និងឧទាហរណ៍កំហុសចំនួន 46 ក្នុង `questions.json`។
-   កម្មវិធីឧទាហរណ៍ចំនួន 9 ក្នុង `examples.json`។
-   មេរៀន កំហុស និងច្បាប់ទាំងអស់នៅស្ថានភាព `draft` រហូតដល់មានការពិនិត្យ និងអនុម័ត។

------------------------------------------------------------------------

## 4. រចនាសម្ព័ន្ធប្រព័ន្ធ (System Structure)

``` text
java-detect-errors/
├── backend/                          Flask API + Knowledge Base + C# Analyzer
│   ├── analyzer/
│   │   ├── Analyzer.csproj           .NET 10 Console Program, references Roslyn
│   │   └── Program.cs                វិភាគកូដក្នុង Memory និងបង្ហាញ Facts JSON + Fixes
│   ├── pedes/
│   │   ├── __init__.py               Flask App Factory, API Routes, CORS, Validation
│   │   ├── analysis.py               ដំណើរការ Extraction → Inference → Explanation/Evidence
│   │   ├── extractor.py              ដំណើរការ Analyzer.dll ដោយសុវត្ថិភាពជា Subprocess
│   │   ├── engine.py                 Forward-Chaining Inference Engine
│   │   ├── conditions.py             Rule Condition Language (==, in, not, ranges, fact refs)
│   │   ├── knowledge.py              ផ្ទុក និងផ្ទៀងផ្ទាត់ JSON Knowledge ទៅក្នុង SQLite
│   │   ├── evidence.py               បង្កើតសំណួរ និងឧទាហរណ៍សម្រាប់កំហុសដែលមិនស្គាល់
│   │   └── history.py                រក្សាទុកប្រវត្តិការវិភាគក្នុង SQLite
│   ├── knowledge/                    ប្រភពទិន្នន័យចំណេះដឹងដែលអាចកែប្រែបាន (JSON)
│   │   ├── lessons/                  ឯកសារមេរៀនទាំង 7 (1-basics.json ដល់ 7-methods.json)
│   │   ├── entries/                  ឯកសារកំហុសនីមួយៗ CS_001.json ដល់ CS_046.json
│   │   ├── shared_rules.json         ច្បាប់ពី Facts → Issue
│   │   ├── facts.json                ឈ្មោះ និងអត្ថន័យរបស់ Facts
│   │   ├── questions.json            សំណួររកភស្តុតាង និងឧទាហរណ៍រោគសញ្ញា
│   │   ├── categories.json           ប្រភេទកំហុស
│   │   ├── examples.json             កម្មវិធីឧទាហរណ៍សម្រាប់ Editor Menu
│   │   └── error-list.md             ទិដ្ឋភាពទូទៅ Knowledge Base និងមេរៀនដែលនៅសល់
│   ├── tests/                        Pytest Tests (engine, API, knowledge, evidence)
│   ├── app.py                        Entry Point; អាន Hosting Environment Variables
│   ├── requirements.txt              Flask, Gunicorn, pytest
│   ├── Dockerfile                    Python 3.13 + .NET 10 SDK Image សម្រាប់ Render
│   └── .dockerignore
├── frontend/                         React + Vite Single-page App
│   ├── public/
│   │   ├── CSharpNotesForProfessionals.pdf   សៀវភៅមេរៀន PDF
│   │   └── favicon.jpg
│   ├── src/
│   │   ├── app/                      App Shell, Top Bar, Page Routing, Global Styles
│   │   ├── features/
│   │   │   ├── code/                 Code Editor, Toolbar, Draft, Backend Status
│   │   │   ├── problems/             Diagnosis Panel, Reasoning, Evidence Request
│   │   │   ├── lessons/              កម្មវិធីរុករកមេរៀន ប្រធានបទ និងកំហុស
│   │   │   ├── book/                 C# Lesson PDF Reader (pdf.js)
│   │   │   └── history/              ទំព័រប្រវត្តិការវិភាគដែលបានរក្សាទុក
│   │   └── shared/                   CodeMirror Editor, i18n, UI Controls, Theme, Request
│   ├── vercel.json                   Vercel Vite Build Configuration
│   ├── vite.config.js                Dev Server + Proxy ទៅកាន់ Port 5001
│   └── package.json
├── README.md
└── PROJECT_OVERVIEW.md
```

------------------------------------------------------------------------

## 5. លំហូរដំណើរការរបស់ប្រព័ន្ធ (System Flow)

### 5.1 លំហូរចាប់ផ្តើមប្រព័ន្ធ (Startup Flow)

1.  Flask ចាប់ផ្តើមដំណើរការតាមរយៈ `backend/app.py`។
2.  `config_from_env()` អាន Hosting Settings ដែលបានកំណត់តាម Environment
    Variables (`DATABASE`, `CORS_ORIGINS`, `TRUSTED_HOSTS`,
    `ALLOW_DRAFT`)។
3.  `knowledge.load()` អានឯកសារ JSON ទាំងអស់នៅក្នុង `backend/knowledge/`
    ផ្ទៀងផ្ទាត់ទិន្នន័យ និងបង្កើត Knowledge Tables ឡើងវិញក្នុង SQLite។
4.  `history.prepare()` បង្កើតតារាង `analyses` ប្រសិនបើវាមិនទាន់មាន។
5.  Frontend ហៅទៅកាន់ `/api/health` ដើម្បីពិនិត្យថា Backend កំពុងដំណើរការឬអត់។

### 5.2 លំហូរវិភាគសំខាន់ (Main Analysis Flow)

``` text
សិស្សសរសេរកូដ C#
        │
        ▼
Frontend POST /api/analyze { code, evidence? }
        │
        ▼
Flask ផ្ទៀងផ្ទាត់ Request
        │
        ▼
extractor.py → backend/analyzer (Roslyn)
        │
        │ វិភាគកូដក្នុង Memory មិនដំណើរការកូដឡើយ
        │
        ▼
ត្រឡប់ព័ត៌មានសម្រាប់បញ្ហានីមួយៗ៖
line, start, end, message, facts, fix?
        │
        ▼
engine.py — Forward-Chaining Inference
        │
        │ facts → issue → diagnosis → category/advice
        │ កត់ត្រា Trace៖ rule_id, matched facts, added facts
        ▼
analysis.py
        │
        ├── រកឃើញ Diagnosis
        │       → Explanation (ខ្មែរ/អង់គ្លេស) + Fix + Trace
        │
        └── មិនរកឃើញ Diagnosis
                → evidence.py បង្កើត Request៖
                     ├── Questions (Facts ដែលខ្វះ)
                     └── Symptoms (ឧទាហរណ៍រោគសញ្ញា)
        │
        ▼
Frontend DiagnosisPanel
        │
        ├── បង្ហាញ Error Card, Compiler Message, Cause, Fix និង Diff
        ├── Apply Fix (កែប្រែកូដក្នុង CodeMirror) និង View Lesson
        ├── បង្ហាញ Explainable Reasoning Steps
        └── ប្រសិនបើគ្មាន Rule៖ ជ្រើសរើសឧទាហរណ៍ ឬឆ្លើយសំណួរបន្ថែម
                │
                ▼
        ផ្ញើ Evidence ទៅ POST /api/analyze ម្តងទៀត ជាមួយកូដដដែល
                │
                ▼
        Rules ដំណើរការម្តងទៀត
                │
                ▼
        បង្ហាញ Diagnosis Card ប្រសិនបើរកឃើញ Rule ដែលត្រូវគ្នា
```

### 5.3 លំហូរភស្តុតាងសម្រាប់កំហុសដែលមិនស្គាល់ (Evidence Flow for Unknown Errors)

-   ប្រសិនបើកំហុសមួយមិនមាន Diagnosis ប្រព័ន្ធ Backend នឹងបញ្ជូន `request` មកវិញ
    ដែលរួមមាន៖
    -   `questions`៖ សំណួរអំពី Facts ដែលនៅខ្វះ និងឧទាហរណ៍សម្រាប់ជួយឆ្លើយ។
    -   `symptoms`៖ កំហុសដែលជួបញឹកញាប់ ព្រមទាំងឧទាហរណ៍កូដដែលខុស
        និងកូដដែលបានកែត្រឹមត្រូវ។
-   សិស្សជ្រើសរើសឧទាហរណ៍ ឬឆ្លើយសំណួរដែលបានផ្តល់ឱ្យ។
-   កម្មវិធីផ្ញើ Facts ទាំងនោះជាភស្តុតាង (`evidence`) ទៅកាន់ `/api/analyze`
    ម្តងទៀត ដោយប្រើកូដដដែល។
-   ប្រសិនបើ Evidence មាន `issue` នោះ Shared Issue Rules នឹងត្រូវបានរំលង
    ដើម្បីជឿទុកចិត្តលើរោគសញ្ញាដែលសិស្សបានផ្តល់។ បន្ទាប់មក Entry Rules
    នឹងធ្វើការសន្និដ្ឋានរក Diagnosis។
-   Evidence នឹងត្រូវបានលុបចេញ នៅពេលសិស្សកែប្រែកូដ។

### 5.4 ទំព័រផ្សេងៗទៀត (Other Pages)

-   **ទំព័រមេរៀន (Lessons Page)៖** `GET /api/rules` បញ្ជូនមេរៀន ប្រធានបទ
    ប្រភេទកំហុស Entries និង Rules។ កំហុសនីមួយៗមាន `broken_code` ដែលត្រូវបានវិភាគ
    ដើម្បីបង្ហាញ Live Diagnosis និង Reasoning។
-   **ទំព័រសៀវភៅ C# (C# Lesson Page)៖** អានឯកសារ
    `CSharpNotesForProfessionals.pdf` នៅក្នុង Browser ដោយប្រើ `pdfjs-dist`។
    អ្នកប្រើប្រាស់អាចប្តូរទំព័រ និង Zoom បានតាម Client-side។
-   **ទំព័រប្រវត្តិ (History Page)៖** អាចរក្សាទុកការវិភាគ (`POST /api/history`)
    បង្ហាញប្រវត្តិថ្មីៗចំនួន 100 បើកមើលឡើងវិញ ប្តូរឈ្មោះ និងលុបកម្មវិធីដែលបានរក្សាទុក។
-   **Theme Mode៖** អាចប្តូររវាង Light Mode និង Dark Mode តាម Top Bar។
    ការកំណត់ត្រូវបានអនុវត្តទូទាំងកម្មវិធីតាម CSS Tokens និងរក្សាទុកក្នុង `localStorage`។
    នៅ Dark Mode ផ្ទៃ PDF Canvas ប្រើ CSS Invert Filter។

### 5.5 API Endpoints

  -------------------------------------------------------------------------
  Method                  Endpoint                គោលបំណង
  ----------------------- ----------------------- -------------------------
  GET                     `/api/health`           ពិនិត្យស្ថានភាព Backend

  POST                    `/api/analyze`          វិភាគកូដ; អាចមាន
                                                  `evidence`; បញ្ជូនលទ្ធផល
                                                  ការធ្វើរោគវិនិច្ឆ័យ ការកែតម្រូវ
                                                  និងសំណើភស្តុតាង

  GET                     `/api/rules`            ទាញយកមេរៀន ប្រធានបទ
                                                  Categories Entries និង
                                                  Rules

  GET                     `/api/examples`         ទាញយកកម្មវិធីឧទាហរណ៍

  POST                    `/api/history`          វិភាគ និងរក្សាទុកប្រវត្តិការវិភាគ

  GET                     `/api/history`          បង្ហាញប្រវត្តិការវិភាគថ្មីៗចំនួន
                                                  100

  GET                     `/api/history/<id>`     ទាញយកប្រវត្តិការវិភាគមួយ

  PATCH                   `/api/history/<id>`     ប្តូរឈ្មោះប្រវត្តិការវិភាគ

  DELETE                  `/api/history/<id>`     លុបប្រវត្តិការវិភាគ
  -------------------------------------------------------------------------

------------------------------------------------------------------------

## 6. បច្ចេកវិទ្យាដែលបានប្រើ (Technology Stack)

  -----------------------------------------------------------------------
  ផ្នែក                                បច្ចេកវិទ្យា
  ----------------------------------- -----------------------------------
  Backend Language                    Python 3.13

  Web Framework                       Flask 3.1

  Production Server                   Gunicorn

  C# Analysis                         C# / .NET 10 SDK, Roslyn
                                      (`Microsoft.CodeAnalysis`,
                                      `Microsoft.CodeAnalysis.CSharp`)

  Database                            SQLite (`sqlite3`, Standard
                                      Library)

  Backend Tests                       pytest

  Frontend                            React 19, Vite 8

  Code Editor                         CodeMirror 6 (C# Mode,
                                      Autocomplete, Errors, Fixes)

  Languages / i18n                    i18next + react-i18next (Khmer
                                      `km`, English `en`)

  PDF Reader                          pdfjs-dist 6

  Linting                             oxlint

  Backend Hosting                     Render (Docker: Python 3.13 + .NET
                                      10 SDK, Prebuilt Analyzer)

  Frontend Hosting                    Vercel (Static Vite Build)
  -----------------------------------------------------------------------

ប្រព័ន្ធនេះមិនប្រើប្រាស់ External Database Server, AI Model ឬ Code-Execution
Service ណាមួយឡើយ។

------------------------------------------------------------------------

## 7. ស្រទាប់សំខាន់ៗរបស់ប្រព័ន្ធ (Important Layers)

  ------------------------------------------------------------------------------------------------
  ស្រទាប់                   ឯកសារ                            ទំនួលខុសត្រូវ
  ----------------------- -------------------------------- ---------------------------------------
  Presentation / UI       `frontend/src/features/*`,       Code Editor, Diagnosis Panel, Lessons,
                          `app/*`                          PDF Reader, History, Theme, Language

  Frontend Services       `shared/request.js`,             API Base URL, localStorage, Theme
                          `shared/storage.js`,             Tokens, Translations និង Compiler
                          `shared/theme.js`,               Message Localization
                          `shared/i18n/*`                  

  API Layer               `backend/pedes/__init__.py`      Routes, Request/Evidence Validation,
                                                           CORS និង Error Responses

  Orchestration           `backend/pedes/analysis.py`      រៀបចំ Extraction → Inference →
                                                           Explanation, ភ្ជាប់ Fix, Evidence Request
                                                           និង History English Fill

  Evidence Extraction     `backend/analyzer/Program.cs`,   Roslyn Diagnostics → Facts, Positions
                          `backend/pedes/extractor.py`     និង Optional Safe Text Edits; Build និង
                                                           Run Analyzer

  Inference               `backend/pedes/engine.py`,       Forward Chaining, Conflict Resolution
                          `backend/pedes/conditions.py`    តាម Priority/Specificity, Trace និង
                                                           Condition Language

  Evidence Requests       `backend/pedes/evidence.py`,     សំណួរ Missing Facts និងឧទាហរណ៍រោគសញ្ញា
                          `knowledge/questions.json`       នៅពេលគ្មាន Rule ត្រូវគ្នា

  Knowledge Management    `backend/pedes/knowledge.py`,    JSON Validation, Loading ទៅ SQLite និង
                          `backend/knowledge/*.json`       Lookup Functions

  Persistence             SQLite តាមរយៈ `knowledge.py` និង  Knowledge Tables ដែលបង្កើតឡើងវិញ
                          `history.py`                     និងតារាងប្រវត្តិការវិភាគដែលរក្សាទុកជាអចិន្ត្រៃយ៍

  Deployment              `backend/Dockerfile`,            Render Backend Container និង Vercel
                          `frontend/vercel.json`,          Frontend Build
                          `README.md`                      
  ------------------------------------------------------------------------------------------------

### របៀបដំណើរការរបស់ Rule Engine (Rule Engine Behavior)

-   Rule មួយនឹងដំណើរការ លុះត្រាតែលក្ខខណ្ឌទាំងអស់របស់វាត្រូវគ្នា។
-   Facts ដែលបាត់បង់ មិនអាចចាត់ទុកថាត្រូវគ្នាបានទេ សូម្បីតែប្រើលក្ខខណ្ឌ `not` ក៏ដោយ។
-   លំដាប់អាទិភាព៖ Rule ដែលមាន Priority ខ្ពស់ជាងគេនឹងដំណើរការមុន។ ប្រសិនបើ
    Priority ស្មើគ្នា Rule ដែលមាន Conditions ច្រើនជាង (មានភាពជាក់លាក់ខ្ពស់ជាង)
    នឹងឈ្នះ។
-   ប្រសិនបើ Rules ដែលមានកម្លាំងស្មើគ្នាផ្តល់លទ្ធផលផ្ទុយគ្នា ប្រព័ន្ធនឹងបង្ហាញស្ថានភាព
    `conflict`។
-   Trace នឹងរក្សាទុករាល់ Rule ដែលបានដំណើរការ ដើម្បីឱ្យ Frontend
    អាចពន្យល់ពីដំណើរការសម្រេចចិត្តបាន។

### ទំនាក់ទំនងរវាង Knowledge Model (Knowledge Model Relationships)

``` text
facts ──used by──> rule.conditions ──fires──> issue / diagnosis / category / advice
rule.adds ──can be used by──> next rule.conditions

Shared Rule:
error_code + facts → issue

Entry Rule 1:
issue + extra facts → diagnosis (CS_###)

Entry Rule 2:
diagnosis → category + advice

questions.json symptom evidence → shared/entry rules → diagnosis
```

------------------------------------------------------------------------

## 8. ការរចនាមូលដ្ឋានទិន្នន័យ (Database Design)

ឯកសារ SQLite៖

-   Local៖ `backend/instance/pedes.sqlite3`
-   Render ជាមួយ Disk៖ `/var/data/pedes.sqlite3` (កំណត់តាម `DATABASE`)

មានក្រុមតារាងឡូជីខលពីរផ្នែកនៅក្នុងឯកសារតែមួយ។

### 8.1 Knowledge Tables (បង្កើតឡើងវិញពី JSON រាល់ពេលចាប់ផ្តើម)

  -----------------------------------------------------------------------
  Table                   Columns                 ការពិពណ៌នា
  ----------------------- ----------------------- -----------------------
  `lessons`               `id` TEXT PK, `number`  ព័ត៌មានមេរៀន ដូចជា id,
                          INTEGER UNIQUE NOT      number, name, name_km
                          NULL, `content` TEXT    និង status
                          (JSON)                  

  `topics`                `id` TEXT PK, `lesson`  ព័ត៌មានប្រធានបទ និង C#
                          TEXT FK → `lessons.id`, Program ពេញលេញ
                          `content` TEXT (JSON)   

  `categories`            `id` TEXT PK, `name`    ប្រភេទកំហុសចំនួន 6
                          TEXT, `name_km` TEXT    

  `entries`               `id` TEXT PK, `lesson`  ព័ត៌មានលម្អិតនៃកំហុសនីមួយៗ
                          TEXT FK → `lessons.id`, 
                          `category` TEXT FK →    
                          `categories.id`,        
                          `status` TEXT,          
                          `content` TEXT (JSON)   

  `rules`                 `rule_id` TEXT PK,      Shared Rules មាន
                          `entry_id` TEXT FK →    `entry_id = NULL`
                          `entries.id`            
                          (nullable), `status`    
                          TEXT, `priority`        
                          INTEGER, `conditions`   
                          TEXT (JSON), `adds`     
                          TEXT (JSON)             

  `facts`                 `name` TEXT PK          ឈ្មោះ Fact
                                                  ទាំងអស់ដែលមានសម្រាប់ Rules
  -----------------------------------------------------------------------

Foreign Keys ត្រូវបានបើកដំណើរការដោយប្រើ `PRAGMA foreign_keys = ON`។

ទិន្នន័យ JSON នៅក្នុង `lessons`, `topics` និង `entries` រក្សាទុក Knowledge
Fields ដើម រួមទាំងឈ្មោះ និងអត្ថបទជាពីរភាសា។

### 8.2 History Table (តារាងប្រវត្តិដែលរក្សាទុកជាអចិន្ត្រៃយ៍)

  -----------------------------------------------------------------------
  Table                   Columns                 ការពិពណ៌នា
  ----------------------- ----------------------- -----------------------
  `analyses`              `id` INTEGER PK         រក្សាទុក Snapshot
                          AUTOINCREMENT,          នៃលទ្ធផលការវិភាគ
                          `created_at` TEXT (UTC  
                          ISO), `code` TEXT,      
                          `results` TEXT (JSON),  
                          `name` TEXT DEFAULT     
                          `''`                    

  -----------------------------------------------------------------------

តារាងនេះត្រូវបានបង្កើតម្តងដោយ `history.prepare()` ហើយរក្សាទុក Result JSON
ពេញលេញនៅពេល Save។ ដូច្នេះ ការផ្លាស់ប្តូរ Rules នៅពេលក្រោយ
មិនធ្វើឱ្យលទ្ធផលនៃការវិភាគចាស់ៗផ្លាស់ប្តូរនោះទេ។

History មិនមាន Foreign Keys ភ្ជាប់ជាមួយ Knowledge Tables ឡើយ
ព្រោះវាដំណើរការដោយឯករាជ្យ។

### 8.3 ទំនាក់ទំនងរវាង Tables (Relationships)

``` text
lessons 1 ──────< topics          (topics.lesson → lessons.id)
lessons 1 ──────< entries         (entries.lesson → lessons.id)
categories 1 ───< entries         (entries.category → categories.id)
entries 1 ──────< rules           (rules.entry_id → entries.id; nullable for shared rules)
facts             (បញ្ជីឈ្មោះ Facts ដាច់ដោយឡែក)
analyses          (ប្រវត្តិដែលបានរក្សាទុក ដោយគ្មាន Foreign Key)
```

សេចក្តីសង្ខេបនៃទំនាក់ទំនង៖

-   មេរៀនមួយអាចមានប្រធានបទជាច្រើន។
-   មេរៀនមួយអាចមានកំហុសជាច្រើន។
-   ប្រភេទកំហុសមួយអាចមានកំហុសជាច្រើន។
-   Entry មួយអាចមាន Rules ជាច្រើន។ Shared Rules មិនស្ថិតនៅក្រោម Entry ណាមួយឡើយ
    (`entry_id` គឺ `NULL`)។
-   Rules យោងទៅកាន់ Facts តាមរយៈឈ្មោះនៅក្នុង JSON (`conditions` និង `adds`)
    មិនមែនតាមរយៈ Foreign Key ទេ។
-   Rules របស់ Entry នីមួយៗភ្ជាប់ទៅកាន់ Diagnosis តាមរយៈតម្លៃរបស់ Fact
    `diagnosis` (`CS_###`)។
-   `questions.json` មិនត្រូវបានរក្សាទុកក្នុង SQLite ទេ ប៉ុន្តែត្រូវបានអានជាឯកសារ
    JSON សម្រាប់ប្រើជាគោលការណ៍ណែនាំក្នុងការបង្កើតសំណួរ និងឧទាហរណ៍។

### 8.4 ឧទាហរណ៍លំហូរទិន្នន័យក្នុង Database (Example Data Flow)

1.  ពេលចាប់ផ្តើមប្រព័ន្ធ៖ JSON → `knowledge.load()` → SQLite Knowledge
    Tables។
2.  API ទាញយកទិន្នន័យតាមរយៈ `knowledge.rules()`, `entries()`, `lessons()`,
    `topics()` និង `categories()` ពី SQLite។
3.  ពេលវិភាគ៖ Analyzer Facts ត្រូវបានបញ្ជូនទៅ `engine.infer()` ជាមួយ Rules
    ដែលបានទាញយកពី SQLite។ លទ្ធផលនៃការសន្និដ្ឋានមិនត្រូវបានសរសេរទៅក្នុង Knowledge
    Tables ទេ។
4.  ពេលរក្សាទុក៖ កូដពេញលេញ និង Results JSON ត្រូវបានរក្សាទុកក្នុងតារាង `analyses`។
5.  នៅពេល Restart ឬ Redeploy៖ Knowledge Tables ត្រូវបានបង្កើតឡើងវិញពី JSON
    ចំណែកឯ `analyses` នៅតែរក្សាទុកដដែល ជាពិសេសនៅពេលមាន Persistent Render
    Disk។

------------------------------------------------------------------------

## 9. ស្ថាបត្យកម្មនៃការដាក់ឱ្យប្រើប្រាស់ (Deployment Architecture)

``` text
Browser
  │
  ├── Frontend: Vercel
  │       React/Vite Static Site, PDF/Favicon Public Files
  │       │
  │       │ fetch VITE_API_URL + /api/...
  │       ▼
  │
  └── Backend: Render Docker Web Service
          Python 3.13 + Flask + Gunicorn
          .NET 10 SDK + Roslyn Analyzer (Prebuilt in Image)
          SQLite Knowledge Tables (បង្កើតឡើងវិញពី JSON ពេល Startup)
          SQLite Analyses History (រក្សាទុកបានជាប់លាប់តែពេលមាន Render Disk)
```

### Hosting Variables សំខាន់ៗ

-   **Render៖** `CORS_ORIGINS`, `ALLOW_DRAFT`, `DATABASE` (Optional),
    `TRUSTED_HOSTS` (Optional)។
-   `RENDER_EXTERNAL_HOSTNAME` ត្រូវបានប្រើប្រាស់ដោយស្វ័យប្រវត្តិ។
-   **Vercel៖** `VITE_API_URL` (Render URL ដោយមិនបញ្ចូល `/api`)។

------------------------------------------------------------------------

## 10. ដែនកំណត់ និងការអភិវឌ្ឍន៍នាពេលអនាគត (Limitations and Future Work)

-   មេរៀនទាំង 7 ត្រូវបានបង្កើតរួចហើយ ប៉ុន្តែ Entries និង Rules នៅតែត្រូវការការពិនិត្យ
    និងអនុម័ត មុនពេលកំណត់ `ALLOW_DRAFT=False` សម្រាប់ Production។
-   Analyzer បច្ចុប្បន្នអាចរាយការណ៍អំពី Compiler Errors ប៉ុណ្ណោះ។
    កំហុសដែលកើតឡើងនៅពេលដំណើរការកម្មវិធី (Runtime Errors) មិនត្រូវបានដំណើរការ
    ឬធ្វើរោគវិនិច្ឆ័យទេ។
-   Rules ដំណើរការតាមលក្ខណៈកំណត់ច្បាស់លាស់ (Deterministic) ដោយមិនប្រើ Machine
    Learning ឬ Certainty Factor ឡើយ។
-   Draft Entries និង Rules ត្រូវបានប្រើប្រាស់តែនៅពេល `ALLOW_DRAFT=True`
    ប៉ុណ្ណោះ។
-   ប្រវត្តិដែលបានរក្សាទុកនៅលើ Render Free Plan នឹងបាត់បង់នៅពេល Restart ឬ
    Redeploy លុះត្រាតែមានការភ្ជាប់ Persistent Disk។
-   ការកែប្រែដោយស្វ័យប្រវត្តិ (Automatic Fixes)
    ត្រូវបានផ្តល់ជូនតែចំពោះកំហុសដែលអាចកែបានដោយសុវត្ថិភាព និងមានភាពច្បាស់លាស់ប៉ុណ្ណោះ។
    ចំពោះកំហុសផ្សេងទៀត ប្រព័ន្ធនឹងពន្យល់ជាអត្ថបទ។

------------------------------------------------------------------------

**ចំណាំ៖** ឯកសារនេះរក្សាទុក Technical Terms សំខាន់ៗដូចជា Expert System, Facts,
Rules, Inference Engine, Roslyn, API, Backend, Frontend និង Database
ជាភាសាអង់គ្លេស ដើម្បីឱ្យងាយស្រួលប្រើប្រាស់ក្នុងការសិក្សា ការអភិវឌ្ឍន៍ និងការធ្វើបទបង្ហាញ។
