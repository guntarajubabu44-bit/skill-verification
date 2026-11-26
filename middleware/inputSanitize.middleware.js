const TEXT_FIELDS = new Set([
  'name', 'title', 'description', 'bio', 'headline', 'location', 'company', 'reason', 'feedback',
  'note', 'notes', 'content', 'writeup', 'criterion', 'message', 'summary', 'jobTitle',
]);
const escapeText = (value) => value.replace(/[&<>"']/g, (character) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#x27;',
})[character]);

const visit = (value, key = '') => {
  if (typeof value === 'string') return TEXT_FIELDS.has(key) ? escapeText(value) : value;
  if (Array.isArray(value)) return value.map((item) => visit(item, key));
  if (value && typeof value === 'object' && !(value instanceof Date) && !Buffer.isBuffer(value)) {
    for (const childKey of Object.keys(value)) value[childKey] = visit(value[childKey], childKey);
  }
  return value;
};

export const sanitizeTextInputs = (req, _res, next) => {
  if (req.body && typeof req.body === 'object') visit(req.body);
  next();
};
export default sanitizeTextInputs;
