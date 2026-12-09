const Request = require('../models/Request');
const { statuses, validateStatusTransition } = require('../services/statusService');
const { addAttachments, removeAttachment, replaceAttachment, publicAttachment, attachmentId } = require('../services/attachmentService');
const { getFilePath } = require('../services/storageService');
const { validateFile, MAX_FILES } = require('../utils/fileValidator');
const { validateFields } = require('../utils/requestFields');

function details({ code, name, email, phone, description, status, attachments, createdAt, updatedAt }) {
  return { code, name, email, phone, description, status, attachments: attachments.map(publicAttachment), createdAt, updatedAt };
}

function codeFilter(req) {
  return { code: req.params.code.toUpperCase() };
}

async function findRequest(req, res) {
  const request = await Request.findOne(codeFilter(req)).lean();
  if (!request) res.status(404).json({ error: 'Solicitação não encontrada.' });
  return request;
}

function findAttachment(request, req, res) {
  const attachment = request.attachments.find((file) => attachmentId(file) === req.params.attachmentId);
  if (!attachment) res.status(404).json({ error: 'Anexo não encontrado.' });
  return attachment;
}

function checkFiles(files, res) {
  if (!files.length) {
    res.status(400).json({ error: 'Selecione um arquivo.' });
    return false;
  }
  for (const file of files) {
    try {
      validateFile(file.buffer);
    } catch (error) {
      res.status(400).json({ error: error.message });
      return false;
    }
  }
  return true;
}

async function list(req, res) {
  const { page = '1', limit = '10', status } = req.query;
  if ([page, limit].some((value) => typeof value !== 'string' || !/^\d+$/.test(value) ||
      !Number.isSafeInteger(Number(value)) || Number(value) < 1) ||
      (status !== undefined && !statuses.includes(status))) {
    return res.status(400).json({ error: 'Página, limite ou status inválido.' });
  }

  const pageNumber = Number(page);
  const pageSize = Math.min(Number(limit), 50);
  const skip = (pageNumber - 1) * pageSize;
  if (!Number.isSafeInteger(skip)) return res.status(400).json({ error: 'Página inválida.' });

  const filter = status ? { status } : {};
  const [items, total] = await Promise.all([
    Request.find(filter).sort({ createdAt: -1, _id: -1 }).skip(skip).limit(pageSize).lean(),
    Request.countDocuments(filter),
  ]);
  return res.json({ items: items.map(details), page: pageNumber, limit: pageSize, total, totalPages: Math.ceil(total / pageSize) });
}

async function detail(req, res) {
  const request = await findRequest(req, res);
  if (request) return res.json(details(request));
}

async function edit(req, res) {
  const { fields, error } = validateFields(req.body || {}, true);
  if (error) return res.status(400).json({ error });
  const updated = await Request.findOneAndUpdate(codeFilter(req), { $set: fields }, { returnDocument: 'after', runValidators: true }).lean();
  if (!updated) return res.status(404).json({ error: 'Solicitação não encontrada.' });
  return res.json(details(updated));
}

async function changeStatus(req, res) {
  const request = await findRequest(req, res);
  if (!request) return;
  const status = typeof req.body?.status === 'string' ? req.body.status : '';
  try {
    validateStatusTransition(request.status, status);
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }

  const updated = await Request.findOneAndUpdate(
    { _id: request._id, status: request.status },
    { $set: { status } },
    { returnDocument: 'after', runValidators: true },
  ).lean();
  if (!updated) return res.status(409).json({ error: 'O status mudou. Atualize a solicitação e tente novamente.' });
  return res.json(details(updated));
}

async function download(req, res, next) {
  const request = await findRequest(req, res);
  if (!request) return;
  const attachment = findAttachment(request, req, res);
  if (!attachment) return;

  return res.download(getFilePath(attachment.storageKey), attachment.fileName, {
    headers: { 'Content-Type': attachment.mimeType, 'X-Content-Type-Options': 'nosniff' },
    cacheControl: false,
  }, (error) => {
    if (!error) return;
    if (!res.headersSent && (error.code === 'ENOENT' || error.status === 404)) {
      return res.status(404).json({ error: 'Anexo não encontrado no armazenamento.' });
    }
    return next(error);
  });
}

async function add(req, res) {
  const request = await findRequest(req, res);
  if (!request) return;
  const files = req.files || [];
  if (!checkFiles(files, res)) return;
  if (request.attachments.length + files.length > MAX_FILES) {
    return res.status(400).json({ error: 'Cada solicitação aceita até 5 anexos.' });
  }
  const added = await addAttachments(request._id, files);
  if (!added) return res.status(400).json({ error: 'Cada solicitação aceita até 5 anexos.' });
  return res.status(201).json({ attachments: added.map(publicAttachment) });
}

async function remove(req, res) {
  const request = await Request.findOne(codeFilter(req)).select('+pendingFileDeletions').lean();
  if (!request) return res.status(404).json({ error: 'Solicitação não encontrada.' });

  const storageKey = request.attachments.find((file) => attachmentId(file) === req.params.attachmentId)?.storageKey
    || request.pendingFileDeletions?.find((key) => attachmentId({ storageKey: key }) === req.params.attachmentId);
  if (!storageKey || !await removeAttachment(request._id, storageKey)) {
    return res.status(404).json({ error: 'Anexo não encontrado.' });
  }
  return res.status(204).end();
}

async function replace(req, res) {
  const request = await findRequest(req, res);
  if (!request) return;
  const attachment = findAttachment(request, req, res);
  if (!attachment || !checkFiles(req.file ? [req.file] : [], res)) return;
  const replacement = await replaceAttachment(request._id, attachment.storageKey, req.file);
  if (!replacement) return res.status(404).json({ error: 'Anexo não encontrado.' });
  return res.json(publicAttachment(replacement));
}

module.exports = { list, detail, edit, changeStatus, download, add, remove, replace };
