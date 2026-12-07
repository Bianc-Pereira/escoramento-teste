const transitions = Object.freeze({
  PENDING: ['UNDER_REVIEW', 'CANCELLED'],
  UNDER_REVIEW: ['APPROVED', 'CANCELLED'],
  APPROVED: [],
  CANCELLED: [],
});

const statuses = Object.freeze(Object.keys(transitions));

function validateStatusTransition(currentStatus, nextStatus) {
  if (!statuses.includes(currentStatus) || !transitions[currentStatus].includes(nextStatus)) {
    throw new Error(`Transição de status não permitida: ${currentStatus} → ${nextStatus}.`);
  }
}

module.exports = { statuses, validateStatusTransition };
