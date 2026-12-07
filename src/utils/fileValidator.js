const MAX_FILES = 5;
const MAX_FILE_SIZE = 10 * 1024 * 1024;

const signatures = [
  { bytes: Buffer.from('%PDF-'), mimeType: 'application/pdf', extension: 'pdf' },
  { bytes: Buffer.from('89504e470d0a1a0a', 'hex'), mimeType: 'image/png', extension: 'png' },
  { bytes: Buffer.from('ffd8ff', 'hex'), mimeType: 'image/jpeg', extension: 'jpg' },
];

const acceptedMimeTypes = signatures.map(({ mimeType }) => mimeType);

function validateFile(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw new Error('O arquivo está vazio ou é inválido.');
  }

  if (buffer.length > MAX_FILE_SIZE) {
    throw new Error('Cada arquivo pode ter até 10 MB.');
  }

  const format = signatures.find(({ bytes }) => buffer.subarray(0, bytes.length).equals(bytes));

  if (!format) {
    throw new Error('Formato inválido. Envie um arquivo PDF, PNG ou JPEG.');
  }

  return { mimeType: format.mimeType, extension: format.extension };
}

module.exports = { MAX_FILES, MAX_FILE_SIZE, acceptedMimeTypes, validateFile };
