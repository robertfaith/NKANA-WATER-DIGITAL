import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    env: {
      NODE_ENV: 'test',
      DATABASE_URL: process.env.TEST_DATABASE_URL ?? 'postgresql://unused@localhost:5432/unused',
      TEST_DATABASE_URL: process.env.TEST_DATABASE_URL ?? '',
      CORS_ORIGINS: 'http://localhost:5173',
      COOKIE_SECURE: 'false',
      GIS_URL: 'http://127.0.0.1:18888/geoserver/nkana_water', // a pretend one, see tests/pretendGis.ts
      ROUTING_URL: 'http://127.0.0.1:18888',
      UPLOAD_DIR: '../nkana-test-uploads',
    },
  },
});
