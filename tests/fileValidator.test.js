const { test } = require('node:test');
const assert = require('node:assert/strict');
const { validateFile } = require('../src/utils/fileValidator');

test('identifica um PDF pela assinatura', () => {
  assert.deepEqual(validateFile(Buffer.from('%PDF-1.7')), {
    mimeType: 'application/pdf',
    extension: 'pdf',
  });
});

test('identifica um PNG pela assinatura', () => {
  assert.deepEqual(validateFile(Buffer.from('89504e470d0a1a0a', 'hex')), {
    mimeType: 'image/png',
    extension: 'png',
  });
});

test('identifica um JPEG pela assinatura', () => {
  assert.deepEqual(validateFile(Buffer.from('ffd8ffe0', 'hex')), {
    mimeType: 'image/jpeg',
    extension: 'jpg',
  });
});

test('rejeita texto disfarçado de PDF', () => {
  assert.throws(() => validateFile(Buffer.from('documento.pdf')), /Formato inválido/);
});

test('rejeita a assinatura de um GIF', () => {
  assert.throws(() => validateFile(Buffer.from('GIF89a')), /Formato inválido/);
});
