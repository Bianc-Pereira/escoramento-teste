const mongoose = require('mongoose');
const { statuses } = require('../services/statusService');
const { MAX_FILES, MAX_FILE_SIZE, acceptedMimeTypes } = require('../utils/fileValidator');

const attachmentSchema = new mongoose.Schema({
  fileName: { type: String, required: true },
  storageKey: { type: String, required: true },
  mimeType: { type: String, required: true, enum: acceptedMimeTypes },
  size: { type: Number, required: true, min: 1, max: MAX_FILE_SIZE },
  uploadedAt: { type: Date, required: true, default: Date.now },
}, { _id: false });

const requestSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, trim: true, lowercase: true },
  phone: { type: String, required: true, trim: true },
  description: { type: String, required: true, trim: true },
  code: { type: String, required: true, unique: true, immutable: true },
  accessTokenHash: { type: String, required: true, select: false, immutable: true },
  status: { type: String, enum: statuses, default: 'PENDING', required: true },
  attachments: {
    type: [attachmentSchema],
    validate: {
      validator: (attachments) => attachments.length <= MAX_FILES,
      message: `Cada solicitação aceita até ${MAX_FILES} anexos.`,
    },
  },
  pendingFileDeletions: { type: [String], select: false },
}, { timestamps: true });

requestSchema.pre('validate', function setInitialStatus() {
  if (this.isNew) this.status = 'PENDING';
});

requestSchema.set('toJSON', {
  transform(_document, result) {
    delete result.accessTokenHash;
    delete result.pendingFileDeletions;
    return result;
  },
});

module.exports = mongoose.model('Request', requestSchema);
