const { before, after, test } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');

process.env.ADMIN_API_KEY = 'chave-admin-de-teste';

const app = require('../src/app');
const Request = require('../src/models/Request');
const { createRequestAccess } = require('../src/utils/requestAccess');

let server;
let baseUrl;

before(async () => {
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server?.listening) {
    await new Promise((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });
  }
});

test('GET /health retorna 503 sem conexão com o MongoDB', async () => {
  const response = await fetch(`${baseUrl}/health`);

  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), {
    status: 'unavailable',
    database: 'unavailable',
  });
});

const adminRoutes = [
  ['GET', '/api/admin/requests'],
  ['POST', '/api/admin/auth/verify'],
];

for (const [method, route] of adminRoutes) {
  test(`${method} ${route} retorna 401 sem chave`, async () => {
    const response = await fetch(baseUrl + route, { method });

    assert.equal(response.status, 401);
    assert.deepEqual(await response.json(), { error: 'Não autorizado' });
  });

  test(`${method} ${route} retorna 401 com chave errada`, async () => {
    const response = await fetch(baseUrl + route, {
      method,
      headers: { 'x-admin-key': 'chave-incorreta' },
    });

    assert.equal(response.status, 401);
    assert.deepEqual(await response.json(), { error: 'Não autorizado' });
  });
}

test('POST /api/admin/auth/verify retorna 200 com a chave correta', async () => {
  const response = await fetch(`${baseUrl}/api/admin/auth/verify`, {
    method: 'POST',
    headers: { 'x-admin-key': process.env.ADMIN_API_KEY },
  });

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { authorized: true });
});

test('POST /api/requests retorna 400 quando faltam campos obrigatórios', async () => {
  const form = new FormData();
  form.set('name', 'Maria Silva');

  const response = await fetch(`${baseUrl}/api/requests`, {
    method: 'POST',
    body: form,
  });

  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), {
    error: 'Preencha nome, e-mail, telefone e descrição.',
  });
});

test('POST /api/requests/lookup aceita o token correto e rejeita o incorreto', async (t) => {
  const { code, accessToken, accessTokenHash } = createRequestAccess();
  t.mock.method(Request, 'findOne', () => ({
    select: () => ({
      lean: async () => ({ code, accessTokenHash, status: 'PENDING', attachments: [] }),
    }),
  }));

  const accepted = await fetch(`${baseUrl}/api/requests/lookup`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ code, accessToken }),
  });
  assert.equal(accepted.status, 200);
  assert.equal((await accepted.json()).code, code);

  const rejected = await fetch(`${baseUrl}/api/requests/lookup`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ code, accessToken: 'token-incorreto' }),
  });
  assert.equal(rejected.status, 404);
  assert.deepEqual(await rejected.json(), { error: 'Solicitação não encontrada ou token inválido' });
});
