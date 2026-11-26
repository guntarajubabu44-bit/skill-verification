export default {
  testEnvironment: 'node',
  transform: {},
<<<<<<< HEAD
  testMatch: ['**/tests/**/*.test.js'],
  verbose: true,
  testTimeout: 60000,
  setupFilesAfterEnv: ['<rootDir>/tests/setup.js'],
=======
  setupFilesAfterEnv: ['./tests/setup.js'],
  testMatch: ['**/tests/**/*.test.js'],
  testTimeout: 60000,
  verbose: true,
  clearMocks: true,
>>>>>>> f9abdb1eaefba5b9275ef3731f7537372d658294
};
