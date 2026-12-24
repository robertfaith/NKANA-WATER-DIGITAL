import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    env: {
      NODE_ENV: 'test',
      DATABASE_URL: 'postgresql://unused@localhost:5432/unused',
      CORS_ORIGINS: 'http://localhost:5173',
      COOKIE_SECURE: 'false',
      UPLOAD_DIR: '../nkana-test-uploads',
    },
  },
});
