// Jest configuration for face-photo-restorer/web.
//
// Root-cause note (Stage 08A-R3):
// Jest 29's transformer loader resolves the string 'babel-jest' from inside
// jest-config's module directory. That puts it on the wrong side of the
// hoisted vs nested boundary: this project has babel-jest@30.4.1 hoisted to
// the workspace root (compatible with @babel/core@8.x) AND jest-config@29.7.0
// pulls in its own nested babel-jest@29.7.0 (which only supports
// @babel/core@^7). Worker resolution picks the nested 29.7.0 because of
// jest-config's location, so .ts/.tsx sources were never transformed and
// TypeScript syntax leaked into the runtime as ReferenceErrors.
//
// Deterministic fix: pin the transformer to the workspace-hoisted
// babel-jest@30 (which we have already verified strips TypeScript via
// @babel/preset-typescript@8 against @babel/core@8). Use an absolute path so
// Jest 29's worker can't fall back to the nested 29.7.0.
//
// This keeps `babel.config.mjs` authoritative — the babel-jest 30.4.1
// transformer loads it via `loadPartialConfigSync(transformOptions)` and
// applies its presets (preset-env + preset-react + preset-typescript).

import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
// Pin to the workspace-hoisted babel-jest 30.4.1 transformer (Babel 8
// compatible). Must NOT be the bare string 'babel-jest'.
const babelJestTransformer = path.resolve(here, 'node_modules', 'babel-jest');

export default {
  testEnvironment: '<rootDir>/tests/jsdom-fetch-env.cjs',
  setupFilesAfterEnv: ['<rootDir>/tests/setup.js'],
  testMatch: ['<rootDir>/tests/**/*.test.ts', '<rootDir>/tests/**/*.test.tsx'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
    '\\.(css|svg|png|jpg|jpeg|webp)$': '<rootDir>/tests/__mocks__/fileMock.js'
  },
  transform: {
    '^.+\\.(ts|tsx|js|jsx)$': babelJestTransformer
  },
  transformIgnorePatterns: ['/node_modules/(?!(react|react-dom)/)'],
  testPathIgnorePatterns: ['/node_modules/', '/dist/', '/public/build/'],
  // Keep the suite stable on small CI/agent hosts. JSDOM-heavy files can
  // otherwise run concurrently and exhaust memory even though assertions pass.
  maxWorkers: 1,
  workerIdleMemoryLimit: '512MB'
};
