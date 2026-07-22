/** Jest config for ESM ("type": "module") + real-Postgres integration tests. */
export default {
  testEnvironment: 'node',
  transform: {},
  setupFiles: ['<rootDir>/tests/setupEnv.js'],
  globalSetup: '<rootDir>/tests/globalSetup.js',
  testTimeout: 20000,
  testMatch: ['**/tests/**/*.test.js'],
};
