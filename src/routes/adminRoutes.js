const { Router } = require('express');
const multer = require('multer');
const admin = require('../controllers/adminController');
const { uploadAttachments, uploadSingleAttachment } = require('../services/attachmentService');

const router = Router();

function upload(middleware) {
  return (req, res, next) => {
    if (!req.is('multipart/form-data')) {
      return res.status(400).json({ error: 'Envie os arquivos como multipart/form-data.' });
    }
    return middleware(req, res, (error) => {
      if (!error) return next();
      if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ error: 'Cada arquivo pode ter até 10 MB.' });
      }
      return res.status(400).json({ error: 'Envie a quantidade permitida de arquivos no campo attachments.' });
    });
  };
}

router.post('/auth/verify', (_req, res) => res.json({ authorized: true }));
router.get('/requests', admin.list);
router.get('/requests/:code', admin.detail);
router.patch('/requests/:code', admin.edit);
router.patch('/requests/:code/status', admin.changeStatus);
router.get('/requests/:code/attachments/:attachmentId', admin.download);
router.post('/requests/:code/attachments', upload(uploadAttachments), admin.add);
router.delete('/requests/:code/attachments/:attachmentId', admin.remove);
router.put('/requests/:code/attachments/:attachmentId', upload(uploadSingleAttachment), admin.replace);

module.exports = router;
