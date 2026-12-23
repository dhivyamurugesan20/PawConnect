export const PET_TYPES = ['Dog', 'Cat', 'Puppy', 'Kitten', 'Rabbit', 'Other'];
export const PET_GENDERS = ['Male', 'Female'];
export const PET_SIZES = ['Small', 'Medium', 'Large'];
export const PET_STATUSES = ['Available', 'Pending', 'Adopted'];
export const VACCINATION_STATUSES = ['Fully vaccinated', 'Partially vaccinated', 'Not vaccinated'];
export const USER_ROLES = ['adopter', 'shelter'];
export const HOUSING_TYPES = ['Apartment', 'House', 'Villa', 'Rented home'];
export const YES_NO = ['Yes', 'No'];
export const APP_STATUSES = ['Pending', 'Approved', 'Rejected'];

export const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v ?? '').trim());
export const isPhone = (v) => /^[0-9+\-\s]{10,14}$/.test(String(v ?? '').trim());
export const isRequired = (v) => String(v ?? '').trim().length > 0;

export function parseAgeYears(ageText) {
  const num = parseFloat(String(ageText ?? ''));
  if (Number.isNaN(num) || num < 0) return null;
  if (/month/i.test(ageText)) return Number((num / 12).toFixed(2));
  if (/week/i.test(ageText)) return Number((num / 52).toFixed(2));
  return Number(num.toFixed(2));
}

export function isSafeImageUrl(value) {
  if (!value) return true;
  const str = String(value).trim();
  if (str.startsWith('/uploads/')) return true;
  if (/^https?:\/\//i.test(str)) return true;
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(str)) return true;
  return false;
}

export function validateRegister(body) {
  const errors = {};
  if (!isRequired(body.name)) errors.name = 'Enter your full name';
  if (!isEmail(body.email)) errors.email = 'Enter a valid email';
  if (!isPhone(body.phone)) errors.phone = 'Enter a valid phone number';
  if (String(body.password ?? '').length < 6) errors.password = 'Use at least 6 characters';
  if (body.confirm !== undefined && body.confirm !== body.password) {
    errors.confirm = 'Passwords do not match';
  }
  const role = body.role ?? 'adopter';
  if (!USER_ROLES.includes(role)) errors.role = 'Account type must be adopter or shelter';
  return errors;
}

export function validateLogin(body) {
  const errors = {};
  if (!isEmail(body.email)) errors.email = 'Enter a valid email';
  if (!isRequired(body.password)) errors.password = 'Enter your password';
  return errors;
}

export function validatePetInput(body, isPartial = false) {
  const errors = {};
  const checkReq = (field, label) => {
    if (!isPartial || body[field] !== undefined) {
      if (!isRequired(body[field])) errors[field] = `${label} is required`;
    }
  };

  checkReq('name', 'Pet name');
  checkReq('breed', 'Breed');
  checkReq('age', 'Age');
  checkReq('description', 'Description');
  checkReq('health', 'Health details');
  checkReq('location', 'Location');
  checkReq('requirements', 'Adoption requirements');

  if (!errors.age && (!isPartial || body.age !== undefined)) {
    if (parseAgeYears(body.age) === null) {
      errors.age = 'Start with a number, like 4 months';
    }
  }

  if (!isPartial || body.type !== undefined) {
    if (!PET_TYPES.includes(body.type)) errors.type = `Type must be one of: ${PET_TYPES.join(', ')}`;
  }

  if (!isPartial || body.gender !== undefined) {
    if (!PET_GENDERS.includes(body.gender)) errors.gender = `Gender must be one of: ${PET_GENDERS.join(', ')}`;
  }

  if (!isPartial || body.size !== undefined) {
    if (!PET_SIZES.includes(body.size)) errors.size = `Size must be one of: ${PET_SIZES.join(', ')}`;
  }

  if (body.status !== undefined && !PET_STATUSES.includes(body.status)) {
    errors.status = `Status must be one of: ${PET_STATUSES.join(', ')}`;
  }

  if (body.vaccination !== undefined && !VACCINATION_STATUSES.includes(body.vaccination)) {
    errors.vaccination = `Vaccination must be one of: ${VACCINATION_STATUSES.join(', ')}`;
  }

  if (body.img !== undefined && !isSafeImageUrl(body.img)) {
    errors.img = 'Image must be an http(s) URL, /uploads/ path, or base64 image data URL';
  }

  if (body.personality !== undefined) {
    if (!Array.isArray(body.personality) || body.personality.some((item) => typeof item !== 'string')) {
      errors.personality = 'Personality must be an array of strings';
    }
  }

  return errors;
}

export function validateApplicationInput(body) {
  const errors = {};
  const petId = Number(body.petId);
  if (!Number.isInteger(petId) || petId <= 0) errors.petId = 'Valid petId is required';
  if (!isRequired(body.applicant)) errors.applicant = 'Enter your full name';
  if (!isEmail(body.email)) errors.email = 'Enter a valid email';
  if (!isPhone(body.phone)) errors.phone = 'Enter a valid phone number';
  if (!(Number(body.age) >= 18)) errors.age = 'You must be 18 or older';
  if (!isRequired(body.address)) errors.address = 'Enter your address';
  if (!isRequired(body.city)) errors.city = 'Enter your city';
  if (!isRequired(body.occupation)) errors.occupation = 'Enter your occupation';
  if (body.housing !== undefined && !HOUSING_TYPES.includes(body.housing)) {
    errors.housing = `Housing must be one of: ${HOUSING_TYPES.join(', ')}`;
  }
  if (body.experience !== undefined && !YES_NO.includes(body.experience)) {
    errors.experience = 'Experience must be Yes or No';
  }
  if (body.owns !== undefined && !YES_NO.includes(body.owns)) {
    errors.owns = 'Current pet ownership must be Yes or No';
  }
  if (String(body.reason ?? '').trim().length < 20) {
    errors.reason = 'Tell us a bit more (20+ characters)';
  }
  if (String(body.care ?? '').trim().length < 20) {
    errors.care = 'Tell us a bit more (20+ characters)';
  }
  if (!body.terms) errors.terms = 'Accept the terms to continue';
  return errors;
}

export function validateContactInput(body) {
  const errors = {};
  if (!isRequired(body.name)) errors.name = 'Required';
  if (!isEmail(body.email)) errors.email = 'Enter a valid email';
  if (!isRequired(body.subject)) errors.subject = 'Required';
  if (String(body.message ?? '').trim().length < 10) {
    errors.message = 'Write at least 10 characters';
  }
  return errors;
}
