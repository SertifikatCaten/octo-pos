jest.mock('../src/middleware/tenantResolver', () => {
  const pool = require('../src/config/database');
  return (req, res, next) => {
    req.tenant_id = '11111111-1111-1111-1111-111111111111';
    req.user = { id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', username: 'andi', role: 'owner' };
    // SET memerlukan literal, jadi kita langsung sisipkan UUID
    pool.query(`SET app.current_tenant_id = '${req.tenant_id}'`)
      .then(() => next())
      .catch(err => next(err));
  };
});

const request = require('supertest');
const express = require('express');
const productsRouter = require('../src/routes/products');

const app = express();
app.use(express.json());
app.use('/api/products', productsRouter);

describe('GET /api/products', () => {
  test('Mendapatkan daftar produk tenant', async () => {
    const res = await request(app).get('/api/products');
    
    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('products');
    expect(Array.isArray(res.body.products)).toBe(true);
    expect(res.body.products.some(p => p.kode_produk === 'P001')).toBe(true);
  });
});