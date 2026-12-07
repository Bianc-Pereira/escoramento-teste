const { randomUUID } = require('node:crypto');
const { mkdir, open, unlink } = require('node:fs/promises');
const path = require('node:path');
const { validateFile } = require('../utils/fileValidator');

function getFilePath(storageKey) {
  if (typeof storageKey !== 'string' || !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}\.(?:pdf|png|jpg)$/.test(storageKey)) {
    throw new Error('Chave de armazenamento inválida.');
  }

  return path.resolve(process.env.UPLOAD_DIR || './uploads', storageKey);
}

async function saveFile(buffer, originalName) {
  const { mimeType, extension } = validateFile(buffer);
  const fileName = path.win32.basename(originalName || '')
    .replace(/[\p{Cc}\p{Cf}<>:"/\\|?*]/gu, '_')
    .trim()
    .slice(0, 200) || `anexo.${extension}`;
  const storageKey = `${randomUUID()}.${extension}`;
  const filePath = getFilePath(storageKey);

  await mkdir(path.dirname(filePath), { recursive: true, mode: 0o700 });
  const file = await open(filePath, 'wx', 0o600);

  try {
    try {
      await file.writeFile(buffer);
    } finally {
      await file.close();
    }
  } catch (error) {
    try {
      await deleteFile(storageKey);
    } catch (cleanupError) {
      throw new AggregateError([error, cleanupError], 'Falha ao gravar e limpar o arquivo.');
    }

    throw error;
  }

  return { fileName, storageKey, mimeType, size: buffer.length, uploadedAt: new Date() };
}

async function deleteFile(storageKey) {
  try {
    await unlink(getFilePath(storageKey));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
}

module.exports = { saveFile, deleteFile, getFilePath };
