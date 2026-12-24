import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app } from '../src/app';

describe('API security basics', () => {
  it('reports health', async () => {
    await request(app).get('/api/v1/health').expect(200);
  });
  it('validates login input', async () => {
    await request(app).post('/api/v1/auth/login').send({ email: 'bad' }).expect(400);
  });
  it('requires sign-in', async () => {
    await request(app).get('/api/v1/audit-logs').expect(401);
  });
  it('rejects untrusted origins', async () => {
    await request(app).post('/api/v1/auth/login').set('Origin', 'http://evil.test').expect(403);
  });
});
