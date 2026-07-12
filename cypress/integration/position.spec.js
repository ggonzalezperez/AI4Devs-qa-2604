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
