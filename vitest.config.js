import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.js'],
    environment: 'node',
    fileParallelism: false, // una sola Mongo de prueba, archivos en serie
    testTimeout: 20_000,
    hookTimeout: 120_000, // la primera vez mongodb-memory-server descarga el binario
  },
});
