const containsLetter = /\p{L}/u;

export const practiceFields = {
  name: { pattern: containsLetter, maxLength: 80 },
  street: { pattern: /^(?=.*\p{L})(?=.*\d).+$/u, maxLength: 120 },
  postalCode: { pattern: /^\d{2}[- ]?\d{3}$/, maxLength: 8, inputMode: 'numeric' },
  city: { pattern: containsLetter, maxLength: 80 },
  email: { pattern: /^[\w%+-]+(?:\.[\w%+-]+)*@(?:(?:[a-z\d](?:[a-z\d-]*[a-z\d])?\.)+test|example\.(?:com|net|org))$/i, maxLength: 120, inputMode: 'email' },
  holder: { pattern: containsLetter, maxLength: 80 },
  number: { pattern: /^\d{12}$/, prefix: '0000', partial: /^\d{0,12}$/, maxLength: 24, inputMode: 'numeric' },
  expiration: { pattern: /^(0[1-9]|1[0-2])(?:\s*\/\s*)?\d{2}$/, maxLength: 8, inputMode: 'numeric' },
  verification: { pattern: /^\d{3,4}$/, maxLength: 4, inputMode: 'numeric' },
  mobileCode: { pattern: /^\d{4}$/, prefix: 'TEST-', partial: /^\d{0,4}$/, maxLength: 9, inputMode: 'numeric' },
  transferReference: { pattern: /^[a-z\d]{4,10}$/i, prefix: 'TEST-', partial: /^[a-z\d]{0,10}$/i, maxLength: 15 },
};

export function validPracticeValue(field, value = '') {
  const { maxLength, pattern } = practiceFields[field];
  return value.length <= maxLength && pattern.test(value.trim());
}

export function normalizePracticeValue(field, value) {
  const { prefix, partial, pattern } = practiceFields[field];
  if (!prefix) return value;

  const compact = field === 'number' ? value.replace(/[\s-]/g, '') : value.toUpperCase();
  if (partial.test(compact)) return compact;

  // A pasted full test value can include the fixed prefix shown beside the input.
  if (compact.startsWith(prefix)) {
    const suffix = compact.slice(prefix.length);
    if (pattern.test(suffix)) return suffix;
  }
  return null;
}
