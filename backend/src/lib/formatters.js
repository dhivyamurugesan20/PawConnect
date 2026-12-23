export function formatUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone || '',
    city: row.city || '',
    role: row.role,
    emailAppUpdates: Boolean(row.email_app_updates),
    newPetAlerts: Boolean(row.new_pet_alerts),
    createdAt: row.created_at,
  };
}

export function formatPet(row) {
  if (!row) return null;
  let personality = [];
  try {
    personality = JSON.parse(row.personality || '[]');
    if (!Array.isArray(personality)) personality = [];
  } catch {
    personality = [];
  }

  return {
    id: row.id,
    name: row.name,
    type: row.type,
    breed: row.breed,
    age: row.age,
    ageYrs: row.age_yrs,
    gender: row.gender,
    size: row.size,
    location: row.location,
    status: row.status,
    img: row.img,
    description: row.description,
    personality,
    health: row.health,
    vaccination: row.vaccination,
    requirements: row.requirements,
    shelterId: row.shelter_id,
    shelter: {
      id: row.shelter_id,
      name: row.shelter_name || '',
      phone: row.shelter_phone || '',
      email: row.shelter_email || '',
    },
    created: row.created,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function formatApplication(row) {
  if (!row) return null;
  const app = {
    id: row.id,
    petId: row.pet_id,
    userId: row.user_id,
    userEmail: row.user_email || row.email,
    applicant: row.applicant,
    email: row.email,
    phone: row.phone,
    age: row.age,
    address: row.address || '',
    city: row.city || '',
    occupation: row.occupation || '',
    housing: row.housing || 'Apartment',
    experience: row.experience || 'No',
    owns: row.owns || 'No',
    reason: row.reason || '',
    care: row.care || '',
    doc: row.doc || '',
    terms: Boolean(row.terms),
    date: row.date,
    status: row.status,
    visit: row.visit || null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };

  if (row.pet_name !== undefined) {
    app.pet = {
      id: row.pet_id,
      name: row.pet_name,
      breed: row.pet_breed,
      type: row.pet_type,
      img: row.pet_img,
      status: row.pet_status,
      location: row.pet_location,
    };
  }
  return app;
}

export function formatNotification(row) {
  if (!row) return null;
  return {
    id: row.id,
    type: row.type,
    message: row.message,
    relatedId: row.related_id || null,
    isRead: Boolean(row.is_read),
    createdAt: row.created_at,
  };
}

export function formatStory(row) {
  if (!row) return null;
  return {
    id: row.id,
    pet: row.pet,
    family: row.family,
    date: row.date,
    img: row.img,
    text: row.text,
  };
}

export const FALLBACK_IMAGES = {
  Dog: 'https://images.unsplash.com/photo-1552053831-71594a27632d?auto=format&fit=crop&w=900&q=80',
  Cat: 'https://images.unsplash.com/photo-1574158622682-e40e69881006?auto=format&fit=crop&w=900&q=80',
  Puppy: 'https://images.unsplash.com/photo-1587300003388-59208cc962cb?auto=format&fit=crop&w=900&q=80',
  Kitten: 'https://images.unsplash.com/photo-1518791841217-8f162f1e1131?auto=format&fit=crop&w=900&q=80',
  Rabbit: 'https://images.unsplash.com/photo-1585110396000-c9ffd4e4b308?auto=format&fit=crop&w=900&q=80',
  Other: 'https://images.unsplash.com/photo-1548767797-d8c844163c4c?auto=format&fit=crop&w=900&q=80',
};
