const CIVILITIES = ['M.', 'Mme'];
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Validate a consumer payload (create or update).
 * @returns {{ value?: object, errors?: Record<string, string> }}
 */
export function validateConsumer(body) {
  const errors = {};
  const input = body !== null && typeof body === 'object' ? body : {};

  const civility = input.civility;
  if (!CIVILITIES.includes(civility)) {
    errors.civility = `civility must be one of: ${CIVILITIES.join(', ')}`;
  }

  for (const field of ['firstname', 'lastname']) {
    const value = input[field];
    if (typeof value !== 'string' || value.trim().length < 2) {
      errors[field] = `${field} is required (2 characters minimum)`;
    }
  }

  if (typeof input.email !== 'string' || !EMAIL_PATTERN.test(input.email)) {
    errors.email = 'email must be a valid address';
  }

  // Phone is optional: when provided it must contain 10 digits (spaces and dots tolerated).
  const phone = input.phone ?? '';
  if (typeof phone !== 'string' || (phone !== '' && !/^\d{10}$/.test(phone.replace(/[\s.]/g, '')))) {
    errors.phone = 'phone must contain 10 digits';
  }

  if (Object.keys(errors).length > 0) {
    return { errors };
  }

  return {
    value: {
      civility,
      firstname: input.firstname.trim(),
      lastname: input.lastname.trim(),
      email: input.email.trim().toLowerCase(),
      phone: phone.replace(/[\s.]/g, ''),
    },
  };
}
