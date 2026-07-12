# Initial prompts — E2E tests for the "Position" interface (Cypress + AI)

> **Module 11 — AI Testing (Part 2): Automated tests & QA with AI**
> **Project:** LTI — Talent Tracking System (ATS)
> **E2E tool:** Cypress 15 · **AI assistant:** CLI coding assistant
> **Methodology:** Explore → Plan → Generate → Verify (AI-assisted E2E testing)
>
> 🌐 English version. The Spanish version is in [`prompts-iniciales.md`](./prompts-iniciales.md).

This document is the **complete record of the exercise expressed as a sequence of prompts**. Each
phase of the work —including the planning, which is itself a prompt/specification— is presented in
order, with the context that originates it, the instruction given to the AI, and the resulting
output. It ends with the run instructions and the verification performed against the real stack.

---

## Table of contents

1. [Project context (starting information)](#1-project-context-starting-information)
2. [The exercise: what is required](#2-the-exercise-what-is-required)
3. [Methodology applied](#3-methodology-applied)
4. [Prompt 0 — Initial brief](#4-prompt-0--initial-brief)
5. [Prompt 1 — Code exploration](#5-prompt-1--code-exploration)
6. [Prompt 2 — Planning (full specification)](#6-prompt-2--planning-full-specification)
7. [Prompt 3 — Generating the tests](#7-prompt-3--generating-the-tests)
8. [Prompt 4 — Cypress scaffolding and configuration](#8-prompt-4--cypress-scaffolding-and-configuration)
9. [Prompt 5 — Verification against the real stack](#9-prompt-5--verification-against-the-real-stack)
10. [Run instructions](#10-run-instructions)
11. [Windows environment notes](#11-windows-environment-notes)
12. [Verification result](#12-verification-result)
13. [Prompting best practices applied](#13-prompting-best-practices-applied)
- [Appendix A — Full source of `position.spec.js`](#appendix-a--full-source-of-positionspecjs)
- [Appendix B — Traceability matrix (requirement → test → assertion)](#appendix-b--traceability-matrix-requirement--test--assertion)
- [Appendix C — Edge cases, limitations and Plan B (mouse drag)](#appendix-c--edge-cases-limitations-and-plan-b-mouse-drag)
- [Appendix D — E2E test lifecycle (diagram)](#appendix-d--e2e-test-lifecycle-diagram)
- [Appendix E — Reproducible verification commands](#appendix-e--reproducible-verification-commands)

---

## 1. Project context (starting information)

LTI is a **full-stack** application (an ATS: applicant tracking system):

| Layer     | Technology                                     | Port |
| --------- | ---------------------------------------------- | ---- |
| Frontend  | React (Create React App) + React-Bootstrap     | 3000 |
| Backend   | Express + TypeScript + Prisma (ORM)            | 3010 |
| DB        | PostgreSQL (in Docker)                          | 5432 |

Backend structure (layered DDD): `application/` (application logic), `domain/` (models),
`presentation/` (controllers), `routes/` (routes), `prisma/` (schema and seed). The frontend lives
in `frontend/src` (React components) and consumes the backend at `http://localhost:3010`.

**Getting started (per the README):** install `frontend` and `backend` dependencies, start
PostgreSQL with `docker-compose up -d`, generate/migrate Prisma and seed the data, run the backend
(`npm start` / `npm run dev`) and the frontend (`npm start`). Project reference docs:
`backend/api-spec.yaml`, `backend/ModeloDatos.md`, `backend/ManifestoBuenasPracticas.md`.

---

## 2. The exercise: what is required

Create **E2E tests with Cypress** for the **"Position"** interface (`/positions/:id`), a **kanban
board** where candidates are dragged between the stages of the hiring process.

**Scenarios to cover:**

- **Position page load**
  1. The **position title** is displayed correctly.
  2. The **columns** for each process stage are shown.
  3. The **candidate cards** appear in the correct column according to their current stage.
- **Candidate stage change**
  1. **Simulate dragging** a card from one column to another.
  2. Verify the card **moves** to the new column.
  3. Verify the stage is **updated in the backend** via `PUT /candidate/:id`.

**Delivery:**
- Create `cypress/integration/position.spec.js` with the load and stage-change tests.
- Include `prompts/prompts-iniciales.md` (with the description and run instructions).
- Run with `npx cypress open`.
- Open a Pull Request with the changes.

> **Endpoint clarification:** the brief says `PUT /candidate/:id` (singular), but the project's real
> route is `PUT /candidates/:id` (**plural**), registered in
> `backend/src/routes/candidateRoutes.ts`. The tests use the real route.

---

## 3. Methodology applied

We follow the dominant **AI-assisted E2E testing** flow, where the developer shifts from "typing
tests" to being a **quality architect and reviewer**:

1. **Explore** — the AI reads the real code (components, routes, seed) and produces a map of the DOM
   structure, the endpoints and the test data.
2. **Plan** — a full specification is written (decisions, selectors, scenarios, verification) and
   validated with the user before writing code.
3. **Generate** — the AI writes the spec and the scaffolding following the specification.
4. **Verify** — it runs against the real stack and the backend contract is checked; human review is
   non-negotiable.

**E2E quality principles applied:**
- **Robust selectors** over fragile CSS: since there is no `data-testid`, elements are located by
  **candidate name** (`.card-title`) and by `react-beautiful-dnd` attributes
  (`data-rbd-droppable-id` / `data-rbd-draggable-id`), not by autogenerated classes.
- **Independence and known state:** the tests start from a deterministic, seeded DB.
- **Spy vs. stub:** `cy.intercept` is used as a **spy** (the backend is not stubbed) for a faithful
  end-to-end run, verifying the real `PUT` contract.
- **Given/When/Then specification** for each scenario.

---

## 4. Prompt 0 — Initial brief

> **Prompt (user → AI):**
> "I have to do the LTI project exercise. I must **create E2E tests for the `position` interface**
> verifying: (1) **Page load** — the position title, the columns for each stage, and that candidate
> cards are in the correct column for their stage; and (2) **Stage change** — simulate dragging a
> card from one column to another, verify it moves, and verify the stage is updated in the backend
> via `PUT /candidate/:id`. Deliver `cypress/integration/position.spec.js`, a
> `prompts/prompts-iniciales.md`, runnable with `npx cypress open`, and open a Pull Request."

**Result:** the scope is narrowed to the `/positions/:id` page and the two scenarios, and the
Explore → Plan → Generate → Verify flow is adopted.

---

## 5. Prompt 1 — Code exploration

> **Prompt (AI, exploration phase):**
> "Analyze `PositionDetails.js` and its children (`StageColumn.js`, `CandidateCard.js`) in the
> frontend, and `seed.ts` in the backend. I need, in order to write reliable Cypress selectors:
> 1. The **exact DOM structure** of the kanban board: element types, `className`, text and `data-*`
>    attributes (including react-beautiful-dnd's).
> 2. How `Droppable`/`Draggable` are wired and what value `draggableId` has.
> 3. Which **endpoint** is called when a card is dropped and with what exact **payload**.
> 4. What **data** the seed generates: positions, stages per position, and candidates/applications
>    with their current stage.
> Do not write code yet; only the report with exact snippets."

**Result — key findings:**

- The `PositionDetails.js` page makes **two chained GETs**: `GET /positions/:id/interviewFlow`
  (title + stages) and `GET /positions/:id/candidates` (candidates with their stage). It places each
  candidate in its column by comparing **by stage NAME** (`currentInterviewStep === stage.title`).
  On drop it calls `PUT /candidates/:candidateId` with
  `{ applicationId: number, currentInterviewStep: number }` (`currentInterviewStep` is the
  **destination stage id**).
- The app has **no `data-testid`**. Derived selectors:

| Element              | Selector                                    |
| -------------------- | ------------------------------------------- |
| Position title       | `h2.text-center` (text = `positionName`)    |
| Column (stage)       | `[data-rbd-droppable-id="<0-based index>"]` |
| Column title         | `.card-header` (text = stage name)          |
| Candidate card       | `[data-rbd-draggable-id="<candidateId>"]`   |
| Candidate name       | `.card-title`                               |
| Rating               | `span[aria-label="rating"]` (N = score)     |

- **Seed data** (position 1 = "Senior Full-Stack Engineer"):
  - *Initial Screening* (stage 1): Carlos García
  - *Technical Interview* (stage 2): John Doe, Jane Smith
  - *Manager Interview* (stage 3): empty
  - (Position 2, "Data Scientist", has a flow **without stages** → not usable for the board.)

---

## 6. Prompt 2 — Planning (full specification)

> Planning **is itself a prompt/specification**: it precisely describes what to build and how to
> verify it, and it is approved before writing code. Below is the full specification.

### 6.1. Design decisions (with rationale)

| Decision | Rationale |
| -------- | --------- |
| **E2E against the real stack** (no stub) | Faithful to the brief ("end to end"). The `PUT` is **spied** with `cy.intercept` (not stubbed) to verify the real call. The `GET`s are intercepted only to **wait** (`cy.wait`) for the load and make it deterministic. |
| **Cypress scaffold at the repo root** | `cypress` is already a `devDependency` of the root `package.json` and the brief asks for the `/cypress/integration` path. `baseUrl = http://localhost:3000`. |
| **Selectors by NAME + `data-rbd-*` attributes** | The app has no `data-testid`; locating by name and by `data-rbd-droppable-id` is robust against id changes. |
| **Drag & drop via react-beautiful-dnd's KEYBOARD sensor** | It's the **most reliable** technique in Cypress: react-beautiful-dnd does not respond well to HTML5 drag events nor to `mousemove` without precise coordinates; its *keyboard sensor* (accessibility) is deterministic. |
| **`specPattern = cypress/integration/**/*.spec.js`** | Cypress 10+ uses `cypress/e2e` by default; adjusted to honor the brief's path on Cypress 15. |

### 6.2. Keyboard drag & drop technique (detail)

Sequence with react-beautiful-dnd's *keyboard sensor*, on the focused card:

1. `.focus()` on the card.
2. **Space** (`keyCode 32`) → *lifts* the card (drag mode).
3. **Arrow right** (`keyCode 39`) → moves to the **column on the right**.
4. **Space** (`keyCode 32`) → *drops* it in the new column.

Short waits (`cy.wait(300)`) are added between key presses (lift/animation) and both `keyCode` and
`which` are sent for maximum compatibility.

### 6.3. Scenarios in Given/When/Then

**Scenario 1 — Position page load**
```
Given  the recruiter opens /positions/1 and the flow and candidates requests have responded
Then   the title shows "Senior Full-Stack Engineer"
And    3 columns are shown: "Initial Screening", "Technical Interview", "Manager Interview"
And    "Initial Screening" contains Carlos García
And    "Technical Interview" contains John Doe and Jane Smith
And    "Manager Interview" is empty
```

**Scenario 2 — Candidate stage change (drag & drop)**
```
Given  the recruiter is on /positions/1 with Carlos García in "Initial Screening"
When   they drag (by keyboard) his card to "Technical Interview"
Then   Carlos García's card appears in "Technical Interview" and no longer in "Initial Screening"
And    PUT /candidates/3 is fired with { applicationId, currentInterviewStep: 2 }
And    the backend responds 200
```

### 6.4. Files to create

```
AI4Devs-qa-2604/
├── cypress.config.js                 # baseUrl, specPattern, supportFile
├── cypress/
│   ├── integration/position.spec.js  # the 2 E2E tests
│   └── support/e2e.js                # minimal support
├── prompts/prompts-iniciales.md      # (ES) + prompts-iniciales-en.md (EN)
└── package.json                      # + cypress:open / cypress:run scripts
```

### 6.5. Verification strategy

Bring up the real stack (Docker + seeded backend + frontend), manually check the board at
`/positions/1`, run `npx cypress open` and validate both scenarios; if the drag flakes, tune the
waits and confirm card focus. Additionally, validate the **backend contract** (the GET and PUT
responses) to ensure the tests' assumptions are correct.

---

## 7. Prompt 3 — Generating the tests

> **Prompt (AI, generation):**
> "Generate `cypress/integration/position.spec.js` with the two scenarios:
> - Locate cards by **name** (`.card-title`) and columns by `data-rbd-droppable-id`.
> - Use `cy.intercept` as a **spy** on the GETs (to wait for the load) and on `PUT /candidates/*`
>   (to verify the stage change).
> - Implement the drag with react-beautiful-dnd's **keyboard sensor** (Space = lift, Arrow right =
>   move, Space = drop), with `keyCode` and `which`.
> - Verify: (a) the card changes column in the UI; (b) the PUT fires on `/candidates/3` with
>   `currentInterviewStep: 2` and responds `200`.
> - Test descriptions in **Spanish**; comment the reason for the keyboard technique."

**Result:** `cypress/integration/position.spec.js` with a `beforeEach` that intercepts the GETs,
visits `/positions/1` and waits for the load; a `describe` "Position page load" with three `it`s
(title, columns, card placement); and a `describe` "Stage change (drag & drop)" that drags Carlos
García to the adjacent column, verifies the UI move and validates the `PUT`.

---

## 8. Prompt 4 — Cypress scaffolding and configuration

> **Prompt (AI, scaffolding):**
> "Create the Cypress scaffold at the **repo root** (cypress is already a root devDependency):
> `cypress.config.js` with `baseUrl http://localhost:3000` and `specPattern
> 'cypress/integration/**/*.spec.js'`; a minimal `cypress/support/e2e.js`; and add the
> `cypress:open` and `cypress:run` scripts to the root `package.json`."

**Result — `cypress.config.js`:**
```js
const { defineConfig } = require('cypress');
module.exports = defineConfig({
  e2e: {
    baseUrl: 'http://localhost:3000',
    specPattern: 'cypress/integration/**/*.spec.js',
    supportFile: 'cypress/support/e2e.js',
    video: false,
  },
});
```
**`package.json` (scripts added):**
```json
"scripts": { "cypress:open": "cypress open", "cypress:run": "cypress run" }
```

---

## 9. Prompt 5 — Verification against the real stack

> **Prompt (AI, verification):**
> "With Docker running, bring up the stack (DB + seeded backend + frontend) and verify that the API
> data matches the tests' assumptions: `GET /positions/1/interviewFlow` (title and 3 stages),
> `GET /positions/1/candidates` (Carlos in Initial Screening; John and Jane in Technical Interview)
> and the `PUT /candidates/3` contract (200 + success message). Leave the DB in its initial state."

**Data verified against the real DB and API:**

`GET /positions/1/interviewFlow` →
```json
{ "positionName": "Senior Full-Stack Engineer",
  "steps": [ { "id": 1, "name": "Initial Screening" },
             { "id": 2, "name": "Technical Interview" },
             { "id": 3, "name": "Manager Interview" } ] }
```
`GET /positions/1/candidates` →
```json
[ { "name": "John Doe",      "step": "Technical Interview", "candidateId": 1, "applicationId": 1, "score": 5 },
  { "name": "Jane Smith",    "step": "Technical Interview", "candidateId": 2, "applicationId": 3, "score": 4 },
  { "name": "Carlos García", "step": "Initial Screening",   "candidateId": 3, "applicationId": 4, "score": 0 } ]
```
`PUT /candidates/3` with `{ "applicationId": 4, "currentInterviewStep": 2 }` →
`200 OK` · `{ "message": "Candidate stage updated successfully", "data": { ... "currentInterviewStep": 2 } }`

**Conclusion:** the position 1 board, the drag target (Carlos García = candidate 3, from stage 1 to
stage 2) and the `PUT` contract **match exactly** what the tests assert.

---

## 10. Run instructions

### 10.1. Bring up the stack

```bash
# 1) Database (PostgreSQL in Docker)
docker-compose up -d

# 2) Backend (http://localhost:3010) with seeded data
cd backend
npm install
npx prisma generate
npx prisma migrate dev          # or: npx prisma migrate reset --force --skip-seed  (clean DB)
npx ts-node prisma/seed.ts      # populate with sample data
npm run dev

# 3) Frontend (http://localhost:3000)
cd frontend
npm install
npm start
```

Manual check: `http://localhost:3000/positions/1` must show three columns, with Carlos García in
*Initial Screening* and John Doe + Jane Smith in *Technical Interview*.

### 10.2. Run Cypress (from the repo root)

```bash
npx cypress open        # interactive → choose E2E → position.spec.js
npm run cypress:open    # equivalent

npx cypress run         # headless (CI)
npm run cypress:run     # equivalent
```

---

## 11. Windows environment notes

### Problem: `&` and spaces in the path

The course folder contains an `&` and spaces (`... Automated tests & QA with IA ...`). On Windows,
the `.cmd` shims used by `npx`/`npm` **break** when the path contains an `&` (cmd.exe treats it as a
command separator). This affects **Cypress and also Prisma** when invoked via `npx` (errors like
`"QA" is not recognized as an internal or external command` / `Cannot find module ...\cypress\bin\cypress`).
A *junction* is **not** a reliable fix: Windows resolves it back to the real path with the `&`.

**Solutions (pick one):**

- **A · Relocate the project (recommended).** Clone/move the repo to a path **without `&` or spaces**
  (e.g. `C:\dev\AI4Devs-qa-2604`) and work from there. Everything (Prisma, seed, backend, Cypress)
  works normally.
- **B · Invoke tools with `node` directly** (bypasses the `.cmd` shim):
  ```bash
  node node_modules/prisma/build/index.js generate
  node node_modules/prisma/build/index.js migrate reset --force --skip-seed
  TS_NODE_TRANSPILE_ONLY=1 node node_modules/ts-node/dist/bin.js --transpile-only prisma/seed.ts
  TS_NODE_TRANSPILE_ONLY=1 node node_modules/ts-node/dist/bin.js --transpile-only src/index.ts
  # Cypress GUI (from your interactive terminal):
  node node_modules/cypress/bin/cypress open
  ```

### Other notes

- **ts-node / Node 24:** with Node ≥20/24 and old `ts-node`, `Debug Failure ...
  resolveTypeReferenceDirective` may appear. Fixed with `--transpile-only`
  (or `TS_NODE_TRANSPILE_ONLY=1`).
- **Re-seed between runs:** the drag & drop scenario **mutates** Carlos García's stage. To repeat
  from the initial state:
  ```bash
  npx prisma migrate reset --force --skip-seed && npx ts-node prisma/seed.ts
  ```
- **Browser execution:** Cypress requires a graphical environment; it does not run in restricted
  headless/sandbox contexts.

---

## 12. Verification result

Against the **running real stack** (Docker + seeded backend) it was confirmed that **all the tests'
assumptions are correct**:

- ✅ `GET /positions/1/interviewFlow` → title "Senior Full-Stack Engineer" and the 3 expected stages.
- ✅ `GET /positions/1/candidates` → Carlos García in *Initial Screening*; John Doe and Jane Smith in
  *Technical Interview*; *Manager Interview* empty.
- ✅ `PUT /candidates/3` `{ applicationId: 4, currentInterviewStep: 2 }` → `200` with
  `"Candidate stage updated successfully"` (state restored after the test).
- ✅ Syntax validated for `cypress.config.js`, `position.spec.js` and `support/e2e.js`.

---

## 13. Prompting best practices applied

- **Describe behavior (Given/When/Then)** rather than pseudocode.
- Ask for **robust selectors** explicitly (name / roles / `data-*`, not fragile classes).
- Ask for **real verification** (run against the stack and check the backend contract), not just
  "does it compile".
- Work in **phases** (explore → plan → generate → verify) and **approve the plan** before generating
  code.
- **Human review** of generated code as a non-negotiable step.

---

## Appendix A — Full source of `position.spec.js`

```js
/// <reference types="cypress" />

/**
 * E2E tests for the "Position" interface (hiring kanban board).
 *
 * Prerequisites to run these tests:
 *   1. PostgreSQL database running (docker-compose up -d).
 *   2. Backend running at http://localhost:3010 with the DB seeded
 *      (npx prisma migrate dev && npx ts-node prisma/seed.ts).
 *   3. Frontend running at http://localhost:3000.
 *
 * The seeded data (seed.ts) generates, for position 1
 * ("Senior Full-Stack Engineer"), three stages and these candidates:
 *   - "Initial Screening"    -> Carlos García
 *   - "Technical Interview"  -> John Doe, Jane Smith
 *   - "Manager Interview"    -> (empty)
 *
 * NOTE: test descriptions are written in Spanish, matching the exercise.
 */

const POSITION_ID = 1;
const POSITION_TITLE = 'Senior Full-Stack Engineer';

const COLUMNS = {
  INITIAL_SCREENING: '[data-rbd-droppable-id="0"]', // Initial Screening
  TECHNICAL_INTERVIEW: '[data-rbd-droppable-id="1"]', // Technical Interview
  MANAGER_INTERVIEW: '[data-rbd-droppable-id="2"]', // Manager Interview
};

const STAGE_TITLES = ['Initial Screening', 'Technical Interview', 'Manager Interview'];

// Key codes used by react-beautiful-dnd's keyboard sensor.
const KEY_SPACE = 32; // lift / drop the card
const KEY_ARROW_RIGHT = 39; // move to the column on the right

describe('Interfaz Position - Tablero de contratación', () => {
  beforeEach(() => {
    // We spy (do not stub) the GETs so we can wait for the board to load.
    cy.intercept('GET', '**/positions/*/interviewFlow').as('getFlow');
    cy.intercept('GET', '**/positions/*/candidates').as('getCandidates');

    cy.visit(`/positions/${POSITION_ID}`);

    // The board renders in two phases: first the columns, then the candidates.
    cy.wait(['@getFlow', '@getCandidates']);
  });

  describe('Carga de la página de Position', () => {
    it('muestra el título de la posición correctamente', () => {
      cy.get('h2.text-center')
        .should('be.visible')
        .and('contain', POSITION_TITLE);
    });

    it('muestra una columna por cada fase del proceso de contratación', () => {
      cy.get('.card-header').should('have.length', STAGE_TITLES.length);

      STAGE_TITLES.forEach((titulo) => {
        cy.get('.card-header').contains(titulo).should('be.visible');
      });
    });

    it('muestra las tarjetas de los candidatos en la columna correcta según su fase', () => {
      // "Initial Screening" -> Carlos García
      cy.get(COLUMNS.INITIAL_SCREENING)
        .should('contain', 'Carlos García')
        .and('not.contain', 'John Doe')
        .and('not.contain', 'Jane Smith');

      // "Technical Interview" -> John Doe and Jane Smith
      cy.get(COLUMNS.TECHNICAL_INTERVIEW).within(() => {
        cy.contains('.card-title', 'John Doe').should('be.visible');
        cy.contains('.card-title', 'Jane Smith').should('be.visible');
      });

      // "Manager Interview" -> empty
      cy.get(COLUMNS.MANAGER_INTERVIEW).find('.card-title').should('not.exist');
    });
  });

  describe('Cambio de fase de un candidato (drag & drop)', () => {
    it('mueve una tarjeta de columna y actualiza la fase en el backend', () => {
      // We spy the PUT that persists the stage change.
      cy.intercept('PUT', '**/candidates/*').as('updateStage');

      // Initial state: Carlos García is in "Initial Screening".
      cy.get(COLUMNS.INITIAL_SCREENING).should('contain', 'Carlos García');

      // We drag Carlos García from "Initial Screening" to "Technical Interview"
      // using react-beautiful-dnd's keyboard sensor (more reliable in Cypress
      // than simulating HTML5 drag events):
      //   Space = lift, Arrow right = move to next column, Space = drop.
      cy.contains('.card-title', 'Carlos García')
        .closest('[data-rbd-draggable-id]')
        .focus()
        .trigger('keydown', { keyCode: KEY_SPACE, which: KEY_SPACE, force: true });

      cy.wait(300); // let rbd register the "lift"

      cy.focused().trigger('keydown', {
        keyCode: KEY_ARROW_RIGHT,
        which: KEY_ARROW_RIGHT,
        force: true,
      });

      cy.wait(300); // let rbd animate the reordering between columns

      cy.focused().trigger('keydown', { keyCode: KEY_SPACE, which: KEY_SPACE, force: true });

      // We verify the card moved to the new column in the UI.
      cy.get(COLUMNS.TECHNICAL_INTERVIEW).should('contain', 'Carlos García');
      cy.get(COLUMNS.INITIAL_SCREENING).should('not.contain', 'Carlos García');

      // We verify the stage was updated in the backend via PUT /candidates/:id.
      cy.wait('@updateStage').then(({ request, response }) => {
        expect(request.method).to.equal('PUT');
        // Carlos García is candidate id 3 in the seeded data.
        expect(request.url).to.match(/\/candidates\/3$/);
        expect(request.body).to.have.property('applicationId');
        expect(request.body.applicationId).to.be.a('number');
        // "Technical Interview" is the step with id 2.
        expect(request.body.currentInterviewStep).to.equal(2);
        expect(response.statusCode).to.equal(200);
      });
    });
  });
});
```

---

## Appendix B — Traceability matrix (requirement → test → assertion)

Each requirement of the brief is covered by a concrete assertion. This matrix gives an at-a-glance
view of **full coverage** of the exercise (a recommended QA practice):

| # | Brief requirement | `describe › it` | Main Cypress assertion |
| - | ----------------- | --------------- | ---------------------- |
| 1 | The position title is displayed | Load › *title* | `cy.get('h2.text-center').should('contain', 'Senior Full-Stack Engineer')` |
| 2 | The columns for each stage are shown | Load › *columns* | `cy.get('.card-header').should('have.length', 3)` + `contains(stage)` per stage |
| 3 | Cards are in the correct column | Load › *cards* | `cy.get('[data-rbd-droppable-id="0"]').should('contain', 'Carlos García')`, col 1 → John/Jane, col 2 empty |
| 4 | Simulate dragging a card | Stage change | `.focus()` + `keydown` Space → Arrow right → Space (keyboard sensor) |
| 5 | The card moves to the new column | Stage change | `col 1 should contain 'Carlos García'` and `col 0 should not.contain` |
| 6 | The stage is updated in the backend (PUT) | Stage change | `cy.wait('@updateStage')` → method `PUT`, URL `/candidates/3`, body `currentInterviewStep: 2`, response `200` |

---

## Appendix C — Edge cases, limitations and Plan B (mouse drag)

**Assumed limitations and mitigations:**

- **Drag fragility (react-beautiful-dnd):** the most delicate point. Mitigated with the *keyboard
  sensor* (deterministic) + short waits + ensuring the card is **focused** before the keys.
- **Seed dependency:** the `PUT` assertions use concrete ids (candidate `3`, stage `2`), valid with
  the **freshly seeded DB**. Card placement is checked by **name**, which keeps the load scenario
  robust even if ids change.
- **Mutable state:** the stage-change scenario **mutates** the DB (moves Carlos). To rerun green,
  re-seed (see Appendix E) or reorder the tests to avoid state dependence.
- **Route case-insensitivity:** the frontend requests `/interviewFlow` (capital F) and the backend
  registers `/interviewflow`; Express is *case-insensitive* by default, so both resolve. The
  intercept glob (`**/positions/*/interviewFlow`) matches the real browser URL.

**Plan B — mouse-event drag** (if in some browser the *keyboard sensor* doesn't respond).
react-beautiful-dnd requires a sequence with several `mousemove`s and a small movement threshold
before activating the drag:

```js
cy.contains('.card-title', 'Carlos García')
  .closest('[data-rbd-draggable-id]')
  .trigger('mousedown', { button: 0, force: true })
  .trigger('mousemove', { clientX: 10, clientY: 0, force: true }); // exceed the start threshold

cy.get('[data-rbd-droppable-id="1"]')
  .trigger('mousemove', { force: true })
  .trigger('mousemove', { clientX: 5, clientY: 5, force: true })   // second move inside the target
  .trigger('mouseup', { force: true });
```

> Recommendation: keep the **keyboard sensor** as the primary technique; use Plan B only if
> reproducible flakiness is observed.

---

## Appendix D — E2E test lifecycle (diagram)

```
        Cypress (real browser, baseUrl :3000)
                 │
   cy.visit('/positions/1')
                 ▼
        React (PositionDetails.js)
                 │  useEffect  ──►  GET /positions/1/interviewFlow ──► [spy @getFlow]
                 │             ──►  GET /positions/1/candidates     ──► [spy @getCandidates]
                 ▼
        Render the kanban board
        ┌────────────────┬────────────────────┬───────────────────┐
        │ Initial Screen.│ Technical Interview│ Manager Interview  │
        │  Carlos García │  John Doe          │   (empty)          │
        │                │  Jane Smith        │                    │
        └────────────────┴────────────────────┴───────────────────┘
                 │
   Keyboard drag: Space → Arrow right → Space
                 ▼
        onDragEnd()  ──►  PUT /candidates/3 { applicationId, currentInterviewStep:2 }  ──► [spy @updateStage]
                 ▼
        Backend (Express) ──► Prisma ──► PostgreSQL (Application.currentInterviewStep = 2)
                 ▼
        Assertions: card in col 1 · PUT 200 · correct body
```

---

## Appendix E — Reproducible verification commands

Commands used to **bring up and validate the real stack** (also useful as the Windows `&`
workaround, invoking with `node` directly). Run from `backend/` with `DATABASE_URL` from `.env`
exported:

```bash
# 1) Prisma client + clean DB
node node_modules/prisma/build/index.js generate
node node_modules/prisma/build/index.js migrate reset --force --skip-seed

# 2) Seed (transpile-only for Node 20+/24 compatibility)
TS_NODE_TRANSPILE_ONLY=1 node node_modules/ts-node/dist/bin.js --transpile-only prisma/seed.ts

# 3) Start backend
TS_NODE_TRANSPILE_ONLY=1 node node_modules/ts-node/dist/bin.js --transpile-only src/index.ts

# 4) (frontend, from frontend/) start CRA
BROWSER=none node node_modules/react-scripts/bin/react-scripts.js start

# 5) Validate the backend contract (the data the tests consume)
curl -s http://localhost:3010/positions/1/interviewFlow
curl -s http://localhost:3010/positions/1/candidates
curl -s -X PUT http://localhost:3010/candidates/3 \
     -H "Content-Type: application/json" \
     -d '{"applicationId":4,"currentInterviewStep":2}'      # -> 200 (remember to restore to step 1)
```

**Checking the DB directly (optional, via Docker + psql):**

```bash
CID=$(docker ps --format "{{.Names}}" | grep "backend-2604-db")
docker exec "$CID" psql -U LTIdbUser -d LTIdb \
  -c 'SELECT id, "positionId", "candidateId", "currentInterviewStep" FROM "Application" ORDER BY id;'
```
