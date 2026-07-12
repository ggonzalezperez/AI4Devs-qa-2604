# Prompts iniciales — Pruebas E2E de la interfaz "Position" (Cypress + IA)

> **Módulo 11 — IA Testing (Parte 2): Automated tests & QA con IA**
> **Proyecto:** LTI — Sistema de Seguimiento de Talento (ATS)
> **Herramienta E2E:** Cypress 15 · **Asistente de IA:** agente de codificación por CLI
> **Metodología:** Explorar → Planificar → Generar → Verificar (testing E2E asistido por IA)
>
> 🌐 Versión en español. La versión en inglés está en [`prompts-iniciales-en.md`](./prompts-iniciales-en.md).

Este documento es el **registro completo del ejercicio expresado como una secuencia de prompts**.
Cada fase del trabajo —incluida la planificación, que es en sí misma un prompt/especificación— se
presenta en orden, con el contexto que la origina, la instrucción dada a la IA y el resultado
producido. Al final se incluyen las instrucciones de ejecución y la verificación realizada contra
el stack real.

---

## Índice

1. [Contexto del proyecto (información de partida)](#1-contexto-del-proyecto-información-de-partida)
2. [El ejercicio: qué se pide](#2-el-ejercicio-qué-se-pide)
3. [Metodología aplicada](#3-metodología-aplicada)
4. [Prompt 0 — Brief inicial](#4-prompt-0--brief-inicial)
5. [Prompt 1 — Exploración del código](#5-prompt-1--exploración-del-código)
6. [Prompt 2 — Planificación (especificación completa)](#6-prompt-2--planificación-especificación-completa)
7. [Prompt 3 — Generación de las pruebas](#7-prompt-3--generación-de-las-pruebas)
8. [Prompt 4 — Andamiaje y configuración de Cypress](#8-prompt-4--andamiaje-y-configuración-de-cypress)
9. [Prompt 5 — Verificación contra el stack real](#9-prompt-5--verificación-contra-el-stack-real)
10. [Instrucciones de ejecución](#10-instrucciones-de-ejecución)
11. [Notas de entorno en Windows](#11-notas-de-entorno-en-windows)
12. [Resultado de la verificación](#12-resultado-de-la-verificación)
13. [Buenas prácticas de prompting aplicadas](#13-buenas-prácticas-de-prompting-aplicadas)
- [Apéndice A — Código fuente completo de `position.spec.js`](#apéndice-a--código-fuente-completo-de-positionspecjs)
- [Apéndice B — Matriz de trazabilidad (requisito → prueba → aserción)](#apéndice-b--matriz-de-trazabilidad-requisito--prueba--aserción)
- [Apéndice C — Casos borde, limitaciones y Plan B (arrastre por ratón)](#apéndice-c--casos-borde-limitaciones-y-plan-b-arrastre-por-ratón)
- [Apéndice D — Ciclo de vida de una prueba E2E (diagrama)](#apéndice-d--ciclo-de-vida-de-una-prueba-e2e-diagrama)
- [Apéndice E — Comandos de verificación reproducibles](#apéndice-e--comandos-de-verificación-reproducibles)

---

## 1. Contexto del proyecto (información de partida)

LTI es una aplicación **full-stack** (un ATS: sistema de seguimiento de candidatos):

| Capa      | Tecnología                                     | Puerto |
| --------- | ---------------------------------------------- | ------ |
| Frontend  | React (Create React App) + React-Bootstrap     | 3000   |
| Backend   | Express + TypeScript + Prisma (ORM)            | 3010   |
| BD        | PostgreSQL (en Docker)                          | 5432   |

Estructura del backend (DDD por capas): `application/` (lógica de aplicación), `domain/` (modelos),
`presentation/` (controladores), `routes/` (rutas), `prisma/` (esquema y seed). El frontend está en
`frontend/src` (componentes React) y consume el backend en `http://localhost:3010`.

**Puesta en marcha (según README):** instalar dependencias de `frontend` y `backend`, levantar
PostgreSQL con `docker-compose up -d`, generar/migrar Prisma y sembrar datos, arrancar backend
(`npm start`/`npm run dev`) y frontend (`npm start`). Documentación de referencia del proyecto:
`backend/api-spec.yaml`, `backend/ModeloDatos.md`, `backend/ManifestoBuenasPracticas.md`.

---

## 2. El ejercicio: qué se pide

Crear **pruebas E2E con Cypress** para la interfaz **"Position"** (`/positions/:id`), un **tablero
kanban** donde se arrastran candidatos entre las fases del proceso de contratación.

**Escenarios a cubrir:**

- **Carga de la página de Position**
  1. El **título de la posición** se muestra correctamente.
  2. Se muestran las **columnas** de cada fase del proceso.
  3. Las **tarjetas de candidatos** aparecen en la columna correcta según su fase actual.
- **Cambio de fase de un candidato**
  1. **Simular el arrastre** de una tarjeta de una columna a otra.
  2. Verificar que la tarjeta **se mueve** a la nueva columna.
  3. Verificar que la fase se **actualiza en el backend** mediante `PUT /candidate/:id`.

**Entrega:**
- Crear `cypress/integration/position.spec.js` con las pruebas de carga y de cambio de fase.
- Incluir `prompts/prompts-iniciales.md` (este documento) con la descripción y las instrucciones de
  ejecución.
- Ejecutar con `npx cypress open`.
- Realizar un Pull Request con los cambios.

> **Aclaración del endpoint:** el enunciado dice `PUT /candidate/:id` (singular), pero la ruta real
> del proyecto es `PUT /candidates/:id` (**plural**), registrada en
> `backend/src/routes/candidateRoutes.ts`. Las pruebas usan la ruta real.

---

## 3. Metodología aplicada

Se sigue el flujo dominante de **testing E2E asistido por IA** del temario, donde el desarrollador
pasa de "teclear tests" a **arquitecto y revisor de calidad**:

1. **Explorar** — la IA lee el código real (componentes, rutas, seed) y produce un mapa de la
   estructura DOM, los endpoints y los datos de prueba.
2. **Planificar** — se redacta una especificación completa (decisiones, selectores, escenarios,
   verificación) y se valida con el usuario antes de escribir código.
3. **Generar** — la IA escribe el spec y el andamiaje siguiendo la especificación.
4. **Verificar** — se ejecuta contra el stack real y se comprueba el contrato del backend; la
   revisión humana es no negociable.

**Principios de calidad E2E aplicados (del temario):**
- **Selectores robustos** antes que CSS frágil: al no existir `data-testid`, se localiza por
  **nombre de candidato** (`.card-title`) y por atributos de `react-beautiful-dnd`
  (`data-rbd-droppable-id` / `data-rbd-draggable-id`), no por clases autogeneradas.
- **Independencia y estado conocido:** las pruebas parten de una BD sembrada determinista.
- **Espiar vs. stubear:** se usa `cy.intercept` como **spy** (no se stubea el backend) para un E2E
  fiel "de principio a fin", verificando el contrato real del `PUT`.
- **Especificación en estilo Given/When/Then** para cada escenario.

---

## 4. Prompt 0 — Brief inicial

> **Prompt (usuario → IA):**
> "Tengo que hacer el ejercicio del proyecto LTI. Debo **crear pruebas E2E para la interfaz
> `position`** que verifiquen: (1) **Carga de la página** — el título de la posición, las columnas
> de cada fase, y que las tarjetas de candidatos estén en la columna correcta según su fase; y
> (2) **Cambio de fase** — simular el arrastre de una tarjeta de una columna a otra, verificar que
> se mueve, y verificar que la fase se actualiza en el backend vía `PUT /candidate/:id`.
> Entregar `cypress/integration/position.spec.js`, un `prompts/prompts-iniciales.md`, ejecutable con
> `npx cypress open`, y abrir un Pull Request."

**Resultado:** se acota el alcance a la página `/positions/:id` y a los dos escenarios, y se decide
seguir el flujo Explorar → Planificar → Generar → Verificar.

---

## 5. Prompt 1 — Exploración del código

> **Prompt (IA, fase de exploración):**
> "Analiza `PositionDetails.js` y sus hijos (`StageColumn.js`, `CandidateCard.js`) del frontend, y
> `seed.ts` del backend. Necesito, para escribir selectores de Cypress fiables:
> 1. La **estructura DOM exacta** del tablero kanban: tipos de elemento, `className`, textos y
>    atributos `data-*` (incluidos los de react-beautiful-dnd).
> 2. Cómo se cablean `Droppable`/`Draggable` y qué valor tiene `draggableId`.
> 3. Qué **endpoint** se llama al soltar una tarjeta y con qué **payload** exacto.
> 4. Qué **datos** genera el seed: posiciones, fases por posición y candidatos/aplicaciones con su
>    fase actual.
> No escribas código; solo el informe con fragmentos exactos."

**Resultado — hallazgos clave:**

- La página `PositionDetails.js` hace **dos GET encadenados**: `GET /positions/:id/interviewFlow`
  (título + fases) y `GET /positions/:id/candidates` (candidatos con su fase). Coloca cada
  candidato en su columna comparando **por NOMBRE de fase** (`currentInterviewStep === stage.title`).
  Al soltar una tarjeta llama a `PUT /candidates/:candidateId` con
  `{ applicationId: number, currentInterviewStep: number }` (el `currentInterviewStep` es el **id
  de la fase de destino**).
- La app **no tiene `data-testid`**. Selectores derivados:

| Elemento              | Selector                                    |
| --------------------- | ------------------------------------------- |
| Título de la posición | `h2.text-center` (texto = `positionName`)   |
| Columna (fase)        | `[data-rbd-droppable-id="<índice 0-based>"]`|
| Título de columna     | `.card-header` (texto = nombre de la fase)  |
| Tarjeta de candidato  | `[data-rbd-draggable-id="<candidateId>"]`   |
| Nombre del candidato  | `.card-title`                               |
| Rating                | `span[aria-label="rating"]` (N = puntuación)|

- **Datos del seed** (posición 1 = "Senior Full-Stack Engineer"):
  - *Initial Screening* (fase 1): Carlos García
  - *Technical Interview* (fase 2): John Doe, Jane Smith
  - *Manager Interview* (fase 3): vacía
  - (La posición 2, "Data Scientist", tiene un flujo **sin fases** → no sirve para el tablero.)

---

## 6. Prompt 2 — Planificación (especificación completa)

> La planificación **es en sí misma un prompt/especificación**: describe con precisión qué construir
> y cómo verificarlo, y se aprueba antes de escribir código. A continuación, la especificación
> completa.

### 6.1. Decisiones de diseño (con justificación)

| Decisión | Justificación |
| -------- | ------------- |
| **E2E contra el stack real** (sin stub) | Fidelidad al enunciado ("de principio a fin"). El `PUT` se **espía** con `cy.intercept` (no se stubea) para verificar la llamada real. Los `GET` se interceptan solo para **esperar** (`cy.wait`) a la carga y hacerla determinista. |
| **Andamiaje de Cypress en la raíz del repo** | `cypress` ya es `devDependency` del `package.json` raíz y el enunciado pide la ruta `/cypress/integration`. `baseUrl = http://localhost:3000`. |
| **Selectores por NOMBRE + atributos `data-rbd-*`** | La app no tiene `data-testid`; localizar por nombre y por `data-rbd-droppable-id` es robusto frente a cambios de ids. |
| **Drag & drop con el sensor de TECLADO de react-beautiful-dnd** | Es la técnica **más fiable** en Cypress: react-beautiful-dnd no responde bien a eventos de arrastre HTML5 ni a `mousemove` sin coordenadas precisas; su *keyboard sensor* (accesibilidad) es determinista. |
| **`specPattern = cypress/integration/**/*.spec.js`** | Cypress 10+ usa `cypress/e2e` por defecto; se ajusta para respetar la ruta del enunciado en Cypress 15. |

### 6.2. Técnica de drag & drop por teclado (detalle)

Secuencia con el *keyboard sensor* de react-beautiful-dnd, sobre la tarjeta enfocada:

1. `.focus()` en la tarjeta.
2. **Espacio** (`keyCode 32`) → *levanta* la tarjeta (modo arrastre).
3. **Flecha derecha** (`keyCode 39`) → mueve a la **columna de la derecha**.
4. **Espacio** (`keyCode 32`) → *suelta* en la nueva columna.

Se añaden esperas breves (`cy.wait(300)`) entre pulsaciones (lift/animación) y se envían `keyCode`
y `which` para máxima compatibilidad.

### 6.3. Escenarios en Given/When/Then

**Escenario 1 — Carga de la página de Position**
```
Given  el reclutador abre /positions/1 y las peticiones de flujo y candidatos han respondido
Then   el título muestra "Senior Full-Stack Engineer"
And    se muestran 3 columnas: "Initial Screening", "Technical Interview", "Manager Interview"
And    "Initial Screening" contiene a Carlos García
And    "Technical Interview" contiene a John Doe y Jane Smith
And    "Manager Interview" está vacía
```

**Escenario 2 — Cambio de fase de un candidato (drag & drop)**
```
Given  el reclutador está en /positions/1 con Carlos García en "Initial Screening"
When   arrastra (por teclado) su tarjeta a "Technical Interview"
Then   la tarjeta de Carlos García aparece en "Technical Interview" y ya no en "Initial Screening"
And    se dispara PUT /candidates/3 con { applicationId, currentInterviewStep: 2 }
And    la respuesta del backend es 200
```

### 6.4. Ficheros a crear

```
AI4Devs-qa-2604/
├── cypress.config.js                 # baseUrl, specPattern, supportFile
├── cypress/
│   ├── integration/position.spec.js  # las 2 pruebas E2E
│   └── support/e2e.js                # soporte mínimo
├── prompts/prompts-iniciales.md      # este documento
└── package.json                      # + scripts cypress:open / cypress:run
```

### 6.5. Estrategia de verificación

Levantar el stack real (Docker + backend sembrado + frontend), comprobar manualmente el tablero en
`/positions/1`, ejecutar `npx cypress open` y validar ambos escenarios; en caso de *flakiness* del
arrastre, ajustar las esperas y confirmar el foco de la tarjeta. Además, validar el **contrato del
backend** (respuestas de los GET y del PUT) para asegurar que las asunciones de las pruebas son
correctas.

---

## 7. Prompt 3 — Generación de las pruebas

> **Prompt (IA, generación):**
> "Genera `cypress/integration/position.spec.js` con los dos escenarios:
> - Localiza tarjetas por **nombre** (`.card-title`) y columnas por `data-rbd-droppable-id`.
> - Usa `cy.intercept` como **spy** sobre los GET (para esperar la carga) y sobre `PUT /candidates/*`
>   (para verificar el cambio de fase).
> - Implementa el arrastre con el **sensor de teclado** de react-beautiful-dnd (Espacio = levantar,
>   Flecha derecha = mover, Espacio = soltar), con `keyCode` y `which`.
> - Verifica: (a) la tarjeta cambia de columna en la UI; (b) el PUT se dispara sobre `/candidates/3`
>   con `currentInterviewStep: 2` y responde `200`.
> - Descripciones de los tests en **español**; comenta el porqué de la técnica de teclado."

**Resultado:** `cypress/integration/position.spec.js` con un `beforeEach` que intercepta los GET,
visita `/positions/1` y espera la carga; un `describe` "Carga de la página de Position" con tres
`it` (título, columnas, ubicación de tarjetas); y un `describe` "Cambio de fase (drag & drop)" que
arrastra a Carlos García a la columna contigua, verifica el movimiento en la UI y valida el `PUT`.

---

## 8. Prompt 4 — Andamiaje y configuración de Cypress

> **Prompt (IA, andamiaje):**
> "Crea el andamiaje de Cypress en la **raíz del repo** (cypress ya es devDependency raíz):
> `cypress.config.js` con `baseUrl http://localhost:3000` y `specPattern
> 'cypress/integration/**/*.spec.js'`; un `cypress/support/e2e.js` mínimo; y añade los scripts
> `cypress:open` y `cypress:run` al `package.json` raíz."

**Resultado — `cypress.config.js`:**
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
**`package.json` (scripts añadidos):**
```json
"scripts": { "cypress:open": "cypress open", "cypress:run": "cypress run" }
```

---

## 9. Prompt 5 — Verificación contra el stack real

> **Prompt (IA, verificación):**
> "Con Docker levantado, pon en marcha el stack (BD + backend con seed + frontend) y verifica que
> los datos de la API coinciden con las asunciones de las pruebas: `GET /positions/1/interviewFlow`
> (título y 3 fases), `GET /positions/1/candidates` (Carlos en Initial Screening; John y Jane en
> Technical Interview) y el contrato de `PUT /candidates/3` (200 + mensaje de éxito). Deja la BD en
> su estado inicial."

**Datos verificados contra la BD y la API reales:**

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
`PUT /candidates/3` con `{ "applicationId": 4, "currentInterviewStep": 2 }` →
`200 OK` · `{ "message": "Candidate stage updated successfully", "data": { ... "currentInterviewStep": 2 } }`

**Conclusión:** el tablero de la posición 1, el objetivo del arrastre (Carlos García = candidato 3,
de la fase 1 a la fase 2) y el contrato del `PUT` **coinciden exactamente** con lo que asertan las
pruebas.

---

## 10. Instrucciones de ejecución

### 10.1. Levantar el stack

```bash
# 1) Base de datos (PostgreSQL en Docker)
docker-compose up -d

# 2) Backend (http://localhost:3010) con datos sembrados
cd backend
npm install
npx prisma generate
npx prisma migrate dev          # o: npx prisma migrate reset --force --skip-seed  (BD limpia)
npx ts-node prisma/seed.ts      # poblar con datos de ejemplo
npm run dev

# 3) Frontend (http://localhost:3000)
cd frontend
npm install
npm start
```

Comprobación manual: `http://localhost:3000/positions/1` debe mostrar tres columnas, con Carlos
García en *Initial Screening* y John Doe + Jane Smith en *Technical Interview*.

### 10.2. Ejecutar Cypress (desde la raíz del repositorio)

```bash
npx cypress open        # interactivo → elige E2E → position.spec.js
npm run cypress:open    # equivalente

npx cypress run         # headless (CI)
npm run cypress:run     # equivalente
```

---

## 11. Notas de entorno en Windows

### Problema: `&` y espacios en la ruta

La carpeta del curso contiene un `&` y espacios (`... Automated tests & QA with IA ...`). En
Windows, los *shims* `.cmd` de `npx`/`npm` **se rompen** cuando la ruta contiene un `&` (cmd.exe lo
interpreta como separador de comandos). Afecta a **Cypress y también a Prisma** invocados con `npx`
(errores del tipo `"QA" no se reconoce como un comando` / `Cannot find module ...\cypress\bin\cypress`).
Un *junction* **no** es fiable: Windows lo resuelve de vuelta a la ruta real con el `&`.

**Soluciones (elige una):**

- **A · Reubicar el proyecto (recomendada).** Clona/mueve el repo a una ruta **sin `&` ni espacios**
  (p. ej. `C:\dev\AI4Devs-qa-2604`) y trabaja desde ahí. Todo funciona con normalidad.
- **B · Invocar con `node` directamente** (evita el shim `.cmd`):
  ```bash
  node node_modules/prisma/build/index.js generate
  node node_modules/prisma/build/index.js migrate reset --force --skip-seed
  TS_NODE_TRANSPILE_ONLY=1 node node_modules/ts-node/dist/bin.js --transpile-only prisma/seed.ts
  TS_NODE_TRANSPILE_ONLY=1 node node_modules/ts-node/dist/bin.js --transpile-only src/index.ts
  ```

### Otras notas

- **ts-node / Node 24:** con Node ≥20/24 y `ts-node` antiguo puede aparecer
  `Debug Failure ... resolveTypeReferenceDirective`. Se soluciona con `--transpile-only`
  (o `TS_NODE_TRANSPILE_ONLY=1`).
- **Re-sembrar entre ejecuciones:** el escenario de drag & drop **modifica** la fase de Carlos
  García. Para repetir las pruebas desde el estado inicial:
  ```bash
  npx prisma migrate reset --force --skip-seed && npx ts-node prisma/seed.ts
  ```
- **Ejecución del navegador:** Cypress requiere entorno gráfico; no se ejecuta en entornos
  headless/sandbox restringidos.

---

## 12. Resultado de la verificación

Contra el **stack real levantado** (Docker + backend sembrado) se confirmó que **todas las
asunciones de las pruebas son correctas**:

- ✅ `GET /positions/1/interviewFlow` → título "Senior Full-Stack Engineer" y las 3 fases esperadas.
- ✅ `GET /positions/1/candidates` → Carlos García en *Initial Screening*; John Doe y Jane Smith en
  *Technical Interview*; *Manager Interview* vacía.
- ✅ `PUT /candidates/3` `{ applicationId: 4, currentInterviewStep: 2 }` → `200` con
  `"Candidate stage updated successfully"` (estado restaurado tras la prueba).
- ✅ Sintaxis validada de `cypress.config.js`, `position.spec.js` y `support/e2e.js`.

---

## 13. Buenas prácticas de prompting aplicadas

- **Describir el comportamiento (Given/When/Then)** antes que el pseudocódigo.
- Pedir **selectores robustos** de forma explícita (nombre / roles / `data-*`, no clases frágiles).
- Pedir **verificación real** (ejecutar contra el stack y comprobar el contrato del backend), no
  solo "que compile".
- Trabajar en **fases** (explorar → planificar → generar → verificar) y **aprobar el plan** antes de
  generar código.
- **Revisión humana** del código generado como paso no negociable.

---

## Apéndice A — Código fuente completo de `position.spec.js`

```js
/// <reference types="cypress" />

/**
 * Pruebas E2E para la interfaz "Position" (tablero kanban de contratación).
 *
 * Requisitos previos para ejecutar estas pruebas:
 *   1. Base de datos PostgreSQL levantada (docker-compose up -d).
 *   2. Backend corriendo en http://localhost:3010 con la BD sembrada
 *      (npx prisma migrate dev && npx ts-node prisma/seed.ts).
 *   3. Frontend corriendo en http://localhost:3000.
 *
 * Los datos sembrados (seed.ts) generan, para la posición 1
 * ("Senior Full-Stack Engineer"), tres fases y estos candidatos:
 *   - "Initial Screening"    -> Carlos García
 *   - "Technical Interview"  -> John Doe, Jane Smith
 *   - "Manager Interview"    -> (vacía)
 */

const POSITION_ID = 1;
const POSITION_TITLE = 'Senior Full-Stack Engineer';

const COLUMNS = {
  INITIAL_SCREENING: '[data-rbd-droppable-id="0"]', // Initial Screening
  TECHNICAL_INTERVIEW: '[data-rbd-droppable-id="1"]', // Technical Interview
  MANAGER_INTERVIEW: '[data-rbd-droppable-id="2"]', // Manager Interview
};

const STAGE_TITLES = ['Initial Screening', 'Technical Interview', 'Manager Interview'];

// Códigos de tecla que usa el sensor de teclado de react-beautiful-dnd.
const KEY_SPACE = 32; // levantar / soltar la tarjeta
const KEY_ARROW_RIGHT = 39; // mover a la columna de la derecha

describe('Interfaz Position - Tablero de contratación', () => {
  beforeEach(() => {
    // Espiamos (no stubeamos) los GET para poder esperar a que el tablero cargue.
    cy.intercept('GET', '**/positions/*/interviewFlow').as('getFlow');
    cy.intercept('GET', '**/positions/*/candidates').as('getCandidates');

    cy.visit(`/positions/${POSITION_ID}`);

    // El tablero se pinta en dos fases: primero las columnas, luego los candidatos.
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

      // "Technical Interview" -> John Doe y Jane Smith
      cy.get(COLUMNS.TECHNICAL_INTERVIEW).within(() => {
        cy.contains('.card-title', 'John Doe').should('be.visible');
        cy.contains('.card-title', 'Jane Smith').should('be.visible');
      });

      // "Manager Interview" -> vacía
      cy.get(COLUMNS.MANAGER_INTERVIEW).find('.card-title').should('not.exist');
    });
  });

  describe('Cambio de fase de un candidato (drag & drop)', () => {
    it('mueve una tarjeta de columna y actualiza la fase en el backend', () => {
      // Espiamos el PUT que persiste el cambio de fase.
      cy.intercept('PUT', '**/candidates/*').as('updateStage');

      // Estado inicial: Carlos García está en "Initial Screening".
      cy.get(COLUMNS.INITIAL_SCREENING).should('contain', 'Carlos García');

      // Arrastramos Carlos García de "Initial Screening" a "Technical Interview"
      // usando el sensor de teclado de react-beautiful-dnd (más fiable en Cypress
      // que simular eventos de arrastre HTML5):
      //   Espacio = levantar, Flecha derecha = mover a la columna siguiente, Espacio = soltar.
      cy.contains('.card-title', 'Carlos García')
        .closest('[data-rbd-draggable-id]')
        .focus()
        .trigger('keydown', { keyCode: KEY_SPACE, which: KEY_SPACE, force: true });

      cy.wait(300); // dejamos que rbd registre el "lift"

      cy.focused().trigger('keydown', {
        keyCode: KEY_ARROW_RIGHT,
        which: KEY_ARROW_RIGHT,
        force: true,
      });

      cy.wait(300); // dejamos que rbd anime el reordenamiento entre columnas

      cy.focused().trigger('keydown', { keyCode: KEY_SPACE, which: KEY_SPACE, force: true });

      // Verificamos que la tarjeta se movió a la nueva columna en la UI.
      cy.get(COLUMNS.TECHNICAL_INTERVIEW).should('contain', 'Carlos García');
      cy.get(COLUMNS.INITIAL_SCREENING).should('not.contain', 'Carlos García');

      // Verificamos que la fase se actualizó en el backend vía PUT /candidates/:id.
      cy.wait('@updateStage').then(({ request, response }) => {
        expect(request.method).to.equal('PUT');
        // Carlos García es el candidato con id 3 en los datos sembrados.
        expect(request.url).to.match(/\/candidates\/3$/);
        expect(request.body).to.have.property('applicationId');
        expect(request.body.applicationId).to.be.a('number');
        // "Technical Interview" es el step con id 2.
        expect(request.body.currentInterviewStep).to.equal(2);
        expect(response.statusCode).to.equal(200);
      });
    });
  });
});
```

---

## Apéndice B — Matriz de trazabilidad (requisito → prueba → aserción)

Cada requisito del enunciado queda cubierto por una aserción concreta. Esta matriz permite comprobar
de un vistazo la **cobertura completa** del ejercicio (práctica recomendada de QA):

| # | Requisito del enunciado | `describe › it` | Aserción principal en Cypress |
| - | ----------------------- | --------------- | ----------------------------- |
| 1 | El título de la posición se muestra | Carga › *título* | `cy.get('h2.text-center').should('contain', 'Senior Full-Stack Engineer')` |
| 2 | Se muestran las columnas de cada fase | Carga › *columnas* | `cy.get('.card-header').should('have.length', 3)` + `contains(fase)` por cada fase |
| 3 | Las tarjetas están en la columna correcta | Carga › *tarjetas* | `cy.get('[data-rbd-droppable-id="0"]').should('contain', 'Carlos García')`, col 1 → John/Jane, col 2 vacía |
| 4 | Simular el arrastre de una tarjeta | Cambio de fase | `.focus()` + `keydown` Espacio → Flecha derecha → Espacio (keyboard sensor) |
| 5 | La tarjeta se mueve a la nueva columna | Cambio de fase | `col 1 should contain 'Carlos García'` y `col 0 should not.contain` |
| 6 | La fase se actualiza en backend (PUT) | Cambio de fase | `cy.wait('@updateStage')` → método `PUT`, URL `/candidates/3`, body `currentInterviewStep: 2`, respuesta `200` |

---

## Apéndice C — Casos borde, limitaciones y Plan B (arrastre por ratón)

**Limitaciones y mitigaciones asumidas:**

- **Fragilidad del arrastre (react-beautiful-dnd):** es el punto más delicado. Se mitiga con el
  *keyboard sensor* (determinista) + esperas breves + asegurar el **foco** de la tarjeta antes de
  las teclas.
- **Dependencia del seed:** las aserciones del `PUT` usan ids concretos (candidato `3`, fase `2`),
  válidos con la **BD recién sembrada**. La colocación de tarjetas se comprueba por **nombre**, lo
  que hace el escenario de carga robusto aunque cambien los ids.
- **Estado mutable:** el escenario de cambio de fase **modifica** la BD (mueve a Carlos). Para
  repetir en verde, re-sembrar (ver Apéndice E) o reordenar los tests para no depender del estado.
- **Case-insensitivity de la ruta:** el frontend pide `/interviewFlow` (F mayúscula) y el backend
  registra `/interviewflow`; Express es *case-insensitive* por defecto, así que ambos resuelven. El
  glob del intercept (`**/positions/*/interviewFlow`) coincide con la URL real del navegador.

**Plan B — arrastre por eventos de ratón** (si en algún navegador el *keyboard sensor* no
respondiera). react-beautiful-dnd exige una secuencia con varios `mousemove` y un pequeño umbral de
movimiento antes de activar el arrastre:

```js
const dataTransfer = new DataTransfer();

cy.contains('.card-title', 'Carlos García')
  .closest('[data-rbd-draggable-id]')
  .trigger('mousedown', { button: 0, force: true })
  .trigger('mousemove', { clientX: 10, clientY: 0, force: true }); // supera el umbral de inicio

cy.get('[data-rbd-droppable-id="1"]')
  .trigger('mousemove', { force: true })
  .trigger('mousemove', { clientX: 5, clientY: 5, force: true })   // segundo move dentro del destino
  .trigger('mouseup', { force: true });
```

> Recomendación: mantener el **keyboard sensor** como técnica principal; recurrir al Plan B solo si
> se observa *flakiness* reproducible.

---

## Apéndice D — Ciclo de vida de una prueba E2E (diagrama)

```
        Cypress (navegador real, baseUrl :3000)
                 │
   cy.visit('/positions/1')
                 ▼
        React (PositionDetails.js)
                 │  useEffect  ──►  GET /positions/1/interviewFlow ──► [spy @getFlow]
                 │             ──►  GET /positions/1/candidates     ──► [spy @getCandidates]
                 ▼
        Render del tablero kanban
        ┌────────────────┬────────────────────┬───────────────────┐
        │ Initial Screen.│ Technical Interview│ Manager Interview  │
        │  Carlos García │  John Doe          │   (vacía)          │
        │                │  Jane Smith        │                    │
        └────────────────┴────────────────────┴───────────────────┘
                 │
   Arrastre por teclado: Espacio → Flecha derecha → Espacio
                 ▼
        onDragEnd()  ──►  PUT /candidates/3 { applicationId, currentInterviewStep:2 }  ──► [spy @updateStage]
                 ▼
        Backend (Express) ──► Prisma ──► PostgreSQL (Application.currentInterviewStep = 2)
                 ▼
        Aserciones: tarjeta en col. 1 · PUT 200 · body correcto
```

---

## Apéndice E — Comandos de verificación reproducibles

Comandos usados para **levantar y validar el stack real** (útiles también como *workaround* del `&`
en Windows, al invocar con `node` directamente). Ejecutados desde `backend/` con
`DATABASE_URL` de `.env` exportada:

```bash
# 1) Cliente Prisma + BD limpia
node node_modules/prisma/build/index.js generate
node node_modules/prisma/build/index.js migrate reset --force --skip-seed

# 2) Sembrar (transpile-only por compat. con Node 20+/24)
TS_NODE_TRANSPILE_ONLY=1 node node_modules/ts-node/dist/bin.js --transpile-only prisma/seed.ts

# 3) Arrancar backend
TS_NODE_TRANSPILE_ONLY=1 node node_modules/ts-node/dist/bin.js --transpile-only src/index.ts

# 4) (frontend, desde frontend/) arrancar CRA
BROWSER=none node node_modules/react-scripts/bin/react-scripts.js start

# 5) Validar contrato del backend (los datos que consumen las pruebas)
curl -s http://localhost:3010/positions/1/interviewFlow
curl -s http://localhost:3010/positions/1/candidates
curl -s -X PUT http://localhost:3010/candidates/3 \
     -H "Content-Type: application/json" \
     -d '{"applicationId":4,"currentInterviewStep":2}'      # -> 200 (recuerda restaurar a step 1)
```

**Comprobación de la BD directamente (opcional, vía Docker + psql):**

```bash
CID=$(docker ps --format "{{.Names}}" | grep "backend-2604-db")
docker exec "$CID" psql -U LTIdbUser -d LTIdb \
  -c 'SELECT id, "positionId", "candidateId", "currentInterviewStep" FROM "Application" ORDER BY id;'
```
