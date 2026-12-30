import dotenv from 'dotenv';
import { defineConfig } from 'vitest/config';

dotenv.config();

const testDbUrl = process.env.TEST_DATABASE_URL || process.env.DATABASE_URL;
if (testDbUrl) {
  process.env.DATABASE_URL = testDbUrl;
}

export default defineConfig({
  test: {
    environment: 'node',
    fileParallelism: false,
    testTimeout: 15000,
    env: {
      DATABASE_URL: testDbUrl,
      JWT_SECRET: process.env.JWT_SECRET || 'test-jwt-secret-key-at-least-32-chars',
      JWT_EXPIRES_IN: '7d',
      NODE_ENV: 'test',
    },
  },
});
