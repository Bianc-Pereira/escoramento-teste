const { Router } = require('express');
const multer = require('multer');
const { createRequest, lookupRequest, downloadAttachment } = require('../controllers/requestController');
const { uploadAttachments } = require('../services/attachmentService');

const router = Router();
const uploadErrors = {
  LIMIT_FILE_SIZE: 'Cada arquivo pode ter até 10 MB.',
  LIMIT_FILE_COUNT: 'Envie no máximo 5 arquivos.',
  LIMIT_UNEXPECTED_FILE: 'Envie até 5 arquivos no campo attachments.',
};

router.use((_req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

router.post('/', (req, res, next) => {
  if (!req.is('multipart/form-data')) {
    return res.status(400).json({ error: 'Envie a solicitação como multipart/form-data.' });
  }

  return uploadAttachments(req, res, (error) => {
    if (!error) return next();
    const message = error instanceof multer.MulterError && uploadErrors[error.code];
    return res.status(400).json({ error: message || 'Não foi possível ler o formulário enviado.' });
  });
}, createRequest);

router.post('/lookup', lookupRequest);
router.get('/:code/attachments/:attachmentId', downloadAttachment);

module.exports = router;
