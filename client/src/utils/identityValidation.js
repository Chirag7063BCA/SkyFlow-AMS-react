const VERHOEFF_D = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [1, 2, 3, 4, 0, 6, 7, 8, 9, 5],
  [2, 3, 4, 0, 1, 7, 8, 9, 5, 6],
  [3, 4, 0, 1, 2, 8, 9, 5, 6, 7],
  [4, 0, 1, 2, 3, 9, 5, 6, 7, 8],
  [5, 9, 8, 7, 6, 0, 4, 3, 2, 1],
  [6, 5, 9, 8, 7, 1, 0, 4, 3, 2],
  [7, 6, 5, 9, 8, 2, 1, 0, 4, 3],
  [8, 7, 6, 5, 9, 3, 2, 1, 0, 4],
  [9, 8, 7, 6, 5, 4, 3, 2, 1, 0],
];

const VERHOEFF_P = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [1, 5, 7, 6, 2, 8, 3, 0, 9, 4],
  [5, 8, 0, 3, 7, 9, 6, 1, 4, 2],
  [8, 9, 1, 6, 0, 4, 3, 5, 2, 7],
  [9, 4, 5, 3, 1, 2, 6, 8, 7, 0],
  [4, 2, 8, 6, 5, 7, 3, 9, 0, 1],
  [2, 7, 9, 3, 8, 0, 6, 4, 1, 5],
  [7, 0, 4, 6, 9, 1, 3, 2, 5, 8],
];

const TRIVIAL_SEQUENCES = new Set([
  '012345', '123456', '234567', '345678', '456789',
  '1234567', '12345678', '123456789', '0123456789',
  '987654', '876543', '765432', '654321', '543210',
  '987654321', '9876543210',
]);

export function isValidVerhoeff(numStr) {
  if (!/^\d+$/.test(numStr)) return false;
  let checksum = 0;
  for (let i = 0; i < numStr.length; i += 1) {
    const digit = numStr.charCodeAt(numStr.length - 1 - i) - 48;
    checksum = VERHOEFF_D[checksum][VERHOEFF_P[i % 8][digit]];
  }
  return checksum === 0;
}

export function validateIdentityDocument(type, number) {
  const docType = String(type || '').trim().toLowerCase();
  const clean = String(number || '').replace(/\s+/g, '').toUpperCase();

  if (docType === 'aadhaar') {
    if (!/^[2-9][0-9]{11}$/.test(clean) || /^(\d)\1{11}$/.test(clean) || !isValidVerhoeff(clean)) {
      return {
        valid: false,
        message: 'Enter a valid 12-digit Aadhaar number (cannot start with 0/1 and must pass UIDAI checksum).',
      };
    }
    return { valid: true, message: '' };
  }

  if (docType === 'passport') {
    if (
      !/^[A-Z0-9]{6,20}$/.test(clean) ||
      !/^(?=.*\d.*\d)/.test(clean) ||
      /^(.)\1+$/.test(clean) ||
      TRIVIAL_SEQUENCES.has(clean)
    ) {
      return {
        valid: false,
        message: 'Enter a valid Passport number (6-20 alphanumeric characters, not repeated or sequential digits).',
      };
    }
    return { valid: true, message: '' };
  }

  return { valid: false, message: 'Select Aadhaar card or Passport and enter a valid document number.' };
}
