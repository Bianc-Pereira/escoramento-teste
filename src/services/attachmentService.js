const multer = require('multer');
const Request = require('../models/Request');
const { MAX_FILES, MAX_FILE_SIZE } = require('../utils/fileValidator');
const { deleteFile } = require('./storageService');

const uploadAttachments = multer({
  storage: multer.memoryStorage(),
  defParamCharset: 'utf8',
  limits: { files: MAX_FILES, fileSize: MAX_FILE_SIZE },
}).array('attachments', MAX_FILES);

async function removeAttachment(requestId, storageKey) {
  // Remover a referência e registrar a exclusão pendente na mesma atualização.
  await Request.updateOne(
    { _id: requestId, 'attachments.storageKey': storageKey },
    {
      $pull: { attachments: { storageKey } },
      $addToSet: { pendingFileDeletions: storageKey },
    },
  );

  const isPending = await Request.exists({ _id: requestId, pendingFileDeletions: storageKey });

  if (!isPending) return false;

  // Se a exclusão falhar, a chave fica registrada para uma nova tentativa.
  await deleteFile(storageKey);
  await Request.updateOne(
    { _id: requestId },
    { $pull: { pendingFileDeletions: storageKey } },
  );

  return true;
}

module.exports = { uploadAttachments, removeAttachment };
