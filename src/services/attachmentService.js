const multer = require('multer');
const Request = require('../models/Request');
const { MAX_FILES, MAX_FILE_SIZE } = require('../utils/fileValidator');
const { hashAccessToken } = require('../utils/requestAccess');
const { saveFile, deleteFile } = require('./storageService');

const upload = multer({
  storage: multer.memoryStorage(),
  defParamCharset: 'utf8',
  limits: { files: MAX_FILES, fileSize: MAX_FILE_SIZE },
});
const uploadAttachments = upload.array('attachments', MAX_FILES);
const uploadSingleAttachment = upload.single('attachments');

function attachmentId({ storageKey }) {
  return hashAccessToken(storageKey);
}

function publicAttachment(attachment) {
  const { fileName, mimeType, size, uploadedAt } = attachment;
  return { id: attachmentId(attachment), fileName, mimeType, size, uploadedAt };
}

async function clearPendingDeletion(requestId, storageKey) {
  try {
    await deleteFile(storageKey);
    await Request.updateOne({ _id: requestId }, { $pull: { pendingFileDeletions: storageKey } });
  } catch (error) {
    console.error('Falha ao concluir exclusão de anexo:', storageKey, error.message);
  }
}

async function removeAttachment(requestId, storageKey) {
  const result = await Request.updateOne(
    { _id: requestId, 'attachments.storageKey': storageKey },
    {
      $pull: { attachments: { storageKey } },
      $addToSet: { pendingFileDeletions: storageKey },
    },
  );
  if (!result.matchedCount && !await Request.exists({ _id: requestId, pendingFileDeletions: storageKey })) {
    return false;
  }

  await clearPendingDeletion(requestId, storageKey);
  return true;
}

async function discardFiles(files) {
  const results = await Promise.allSettled(files.map(({ storageKey }) => deleteFile(storageKey)));
  for (const result of results) {
    if (result.status === 'rejected') console.error('Falha ao limpar anexo:', result.reason);
  }
}

async function addAttachments(requestId, files) {
  const attachments = [];
  try {
    for (const file of files) attachments.push(await saveFile(file.buffer, file.originalname));
    const result = await Request.updateOne(
      { _id: requestId, [`attachments.${MAX_FILES - files.length}`]: { $exists: false } },
      { $push: { attachments: { $each: attachments } } },
      { runValidators: true },
    );
    if (result.matchedCount) return attachments;
  } catch (error) {
    await discardFiles(attachments);
    throw error;
  }

  await discardFiles(attachments);
  return null;
}

async function replaceAttachment(requestId, oldKey, file) {
  const replacement = await saveFile(file.buffer, file.originalname);
  let result;
  try {
    result = await Request.updateOne(
      { _id: requestId, 'attachments.storageKey': oldKey },
      {
        $set: { 'attachments.$': replacement },
        $addToSet: { pendingFileDeletions: oldKey },
      },
      { runValidators: true },
    );
  } catch (error) {
    await discardFiles([replacement]);
    throw error;
  }
  if (!result.matchedCount) {
    await discardFiles([replacement]);
    return null;
  }

  await clearPendingDeletion(requestId, oldKey);
  return replacement;
}

module.exports = {
  uploadAttachments, uploadSingleAttachment, attachmentId, publicAttachment,
  addAttachments, removeAttachment, replaceAttachment,
};
