const request = require('supertest');
const express = require('express');
const authRouter = require('../src/routes/auth');

const app = express();
app.use(express.json());
app.use('/api/auth', authRouter);

describe('POST /api/auth/login', () => {
  test('Login berhasil dengan username dan password valid', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ username: 'andi', password: 'andi123' });
    
    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('token');
    expect(res.body.user.username).toBe('andi');
  });

  test('Login gagal dengan password salah', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ username: 'andi', password: 'salah' });
    
    expect(res.statusCode).toBe(401);
  });

  test('Validasi input: username terlalu pendek', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ username: 'ab', password: '1234' });
    
    expect(res.statusCode).toBe(400);
    expect(res.body.detail).toContain('Username minimal 3 karakter');
  });
});