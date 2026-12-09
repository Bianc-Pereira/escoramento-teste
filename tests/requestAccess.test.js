const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createRequestAccess, hashAccessToken } = require('../src/utils/requestAccess');
const { validateFields } = require('../src/utils/requestFields');

test('gera códigos distintos no formato LOC seguido de 16 dígitos hexadecimais', () => {
  const first = createRequestAccess();
  const second = createRequestAccess();

  assert.match(first.code, /^LOC-[0-9A-F]{16}$/);
  assert.match(second.code, /^LOC-[0-9A-F]{16}$/);
  assert.notEqual(first.code, second.code);
});

test('gera um token em base64url e o hash SHA-256 correspondente', () => {
  const { accessToken, accessTokenHash } = createRequestAccess();

  assert.match(accessToken, /^[A-Za-z0-9_-]{43}$/);
  assert.match(accessTokenHash, /^[0-9a-f]{64}$/);
  assert.equal(hashAccessToken(accessToken), accessTokenHash);
  assert.notEqual(hashAccessToken('token-incorreto'), accessTokenHash);
});

const validFields = {
  name: 'Maria Silva',
  email: 'maria@example.com',
  phone: '11999999999',
  description: 'Locação de equipamentos',
};

test('aceita campos válidos e remove espaços das extremidades', () => {
  assert.deepEqual(validateFields({ ...validFields, name: '  Maria Silva  ' }), {
    fields: validFields,
  });
});

test('rejeita e-mail inválido', () => {
  assert.deepEqual(validateFields({ ...validFields, email: 'maria@' }), {
    error: 'Informe um e-mail válido.',
  });
});

test('rejeita campo obrigatório em branco', () => {
  assert.deepEqual(validateFields({ ...validFields, description: '   ' }), {
    error: 'Preencha nome, e-mail, telefone e descrição.',
  });
});
