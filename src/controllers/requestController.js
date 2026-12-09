const { timingSafeEqual } = require('node:crypto');
const Request = require('../models/Request');
const { createRequestAccess, hashAccessToken } = require('../utils/requestAccess');
const { validateFile } = require('../utils/fileValidator');
const { saveFile, deleteFile, getFilePath } = require('../services/storageService');

const { readText, validateFields } = require('../utils/requestFields');
const { attachmentId, publicAttachment } = require('../services/attachmentService');

const unavailable = 'Solicitação não encontrada ou token inválido';

async function findAuthorizedRequest(code, accessToken) {
  const request = await Request.findOne({ code: code.toUpperCase() }).select('+accessTokenHash').lean();
  if (!request) return null;

  const stored = Buffer.from(request.accessTokenHash, 'hex');
  const provided = Buffer.from(hashAccessToken(accessToken), 'hex');
  return stored.length === provided.length && timingSafeEqual(stored, provided) ? request : null;
}

async function createRequest(req, res) {
  const { fields, error } = validateFields(req.body || {});
  if (error) return res.status(400).json({ error });

  const files = req.files || [];
  for (const file of files) {
    try {
      validateFile(file.buffer);
    } catch (error) {
      return res.status(400).json({ error: `Arquivo "${file.originalname}": ${error.message}` });
    }
  }

  const attachments = [];
  let request;
  let accessToken;

  try {
    for (const file of files) {
      attachments.push(await saveFile(file.buffer, file.originalname));
    }

    const access = createRequestAccess();
    accessToken = access.accessToken;
    request = await Request.create({
      ...fields,
      code: access.code,
      accessTokenHash: access.accessTokenHash,
      attachments,
    });
  } catch (error) {
    const cleanup = await Promise.allSettled(attachments.map(({ storageKey }) => deleteFile(storageKey)));
    for (const result of cleanup) {
      if (result.status === 'rejected') console.error('Falha ao limpar anexo:', result.reason);
    }
    console.error('Falha ao criar solicitação:', error.message);
    return res.status(500).json({ error: 'Não foi possível criar a solicitação. Tente novamente.' });
  }

  return res.status(201).json({
    code: request.code,
    accessToken,
    status: request.status,
    createdAt: request.createdAt,
    attachments: request.attachments.map(publicAttachment),
  });
}

async function lookupRequest(req, res) {
  const code = readText(req.body?.code);
  const accessToken = readText(req.body?.accessToken);

  if (!code || !accessToken) {
    return res.status(400).json({ error: 'Informe o código e o token de acesso.' });
  }

  try {
    const request = await findAuthorizedRequest(code, accessToken);
    if (!request) return res.status(404).json({ error: unavailable });

    const { name, email, phone, description, status, createdAt, updatedAt } = request;
    return res.json({
      code: request.code, name, email, phone, description, status, createdAt, updatedAt,
      attachments: request.attachments.map(publicAttachment),
    });
  } catch (error) {
    console.error('Falha ao consultar solicitação:', error.message);
    return res.status(500).json({ error: 'Não foi possível consultar a solicitação.' });
  }
}

async function downloadAttachment(req, res, next) {
  const accessToken = readText(req.get('x-access-token'));
  if (!accessToken) return res.status(400).json({ error: 'Informe o token de acesso.' });

  try {
    const request = await findAuthorizedRequest(req.params.code, accessToken);
    if (!request) return res.status(404).json({ error: unavailable });

    const attachment = request.attachments.find((item) => attachmentId(item) === req.params.attachmentId);
    if (!attachment) return res.status(404).json({ error: 'Anexo não encontrado.' });

    const filePath = getFilePath(attachment.storageKey);
    return res.download(filePath, attachment.fileName, {
      headers: { 'Content-Type': attachment.mimeType, 'X-Content-Type-Options': 'nosniff' },
      cacheControl: false,
    }, (error) => {
      if (!error) return;
      if (res.headersSent) return next(error);
      if (error.code === 'ENOENT' || error.status === 404) {
        return res.status(404).json({ error: 'Anexo não encontrado.' });
      }
      return next(error);
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = { createRequest, lookupRequest, downloadAttachment };
