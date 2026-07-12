const { defineConfig } = require('cypress');

module.exports = defineConfig({
  e2e: {
    baseUrl: 'http://localhost:3000',
    // El enunciado pide el spec en /cypress/integration; en Cypress 15 lo habilitamos
    // ajustando el specPattern (por defecto sería cypress/e2e).
    specPattern: 'cypress/integration/**/*.spec.js',
    supportFile: 'cypress/support/e2e.js',
    video: false,
  },
});
