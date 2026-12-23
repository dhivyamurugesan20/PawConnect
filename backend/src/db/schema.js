const TABLE_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    email VARCHAR(255) NOT NULL,
    phone VARCHAR(30) NOT NULL DEFAULT '',
    city VARCHAR(100) NOT NULL DEFAULT '',
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('adopter', 'shelter') NOT NULL DEFAULT 'adopter',
    email_app_updates TINYINT(1) NOT NULL DEFAULT 1,
    new_pet_alerts TINYINT(1) NOT NULL DEFAULT 1,
    created_at VARCHAR(40) NOT NULL,
    UNIQUE KEY uq_users_email (email)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS pets (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    type ENUM('Dog', 'Cat', 'Puppy', 'Kitten', 'Rabbit', 'Other') NOT NULL,
    breed VARCHAR(120) NOT NULL,
    age VARCHAR(50) NOT NULL,
    age_yrs DOUBLE NOT NULL,
    gender ENUM('Male', 'Female') NOT NULL,
    size ENUM('Small', 'Medium', 'Large') NOT NULL,
    location VARCHAR(120) NOT NULL,
    status ENUM('Available', 'Pending', 'Adopted') NOT NULL DEFAULT 'Available',
    img LONGTEXT NOT NULL,
    description TEXT NOT NULL,
    personality TEXT NOT NULL,
    health TEXT NOT NULL,
    vaccination ENUM('Fully vaccinated', 'Partially vaccinated', 'Not vaccinated') NOT NULL DEFAULT 'Fully vaccinated',
    requirements TEXT NOT NULL,
    shelter_id INT NOT NULL,
    created BIGINT NOT NULL,
    created_at VARCHAR(40) NOT NULL,
    updated_at VARCHAR(40) NOT NULL,
    KEY idx_pets_type (type),
    KEY idx_pets_status (status),
    KEY idx_pets_location (location),
    KEY idx_pets_shelter_id (shelter_id),
    CONSTRAINT fk_pets_shelter FOREIGN KEY (shelter_id) REFERENCES users(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS favourites (
    user_id INT NOT NULL,
    pet_id INT NOT NULL,
    created_at VARCHAR(40) NOT NULL,
    PRIMARY KEY (user_id, pet_id),
    CONSTRAINT fk_favs_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_favs_pet FOREIGN KEY (pet_id) REFERENCES pets(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS applications (
    id VARCHAR(64) PRIMARY KEY,
    pet_id INT NOT NULL,
    user_id INT NULL,
    user_email VARCHAR(255) NOT NULL,
    applicant VARCHAR(150) NOT NULL,
    email VARCHAR(255) NOT NULL,
    phone VARCHAR(30) NOT NULL,
    age INT NULL,
    address VARCHAR(255) NOT NULL DEFAULT '',
    city VARCHAR(100) NOT NULL DEFAULT '',
    occupation VARCHAR(120) NOT NULL DEFAULT '',
    housing VARCHAR(50) NOT NULL DEFAULT 'Apartment',
    experience VARCHAR(10) NOT NULL DEFAULT 'No',
    owns VARCHAR(10) NOT NULL DEFAULT 'No',
    reason TEXT NOT NULL,
    care TEXT NOT NULL,
    doc VARCHAR(255) NOT NULL DEFAULT '',
    terms TINYINT(1) NOT NULL DEFAULT 1,
    date VARCHAR(20) NOT NULL,
    status ENUM('Pending', 'Approved', 'Rejected') NOT NULL DEFAULT 'Pending',
    visit VARCHAR(40) NULL,
    created_at VARCHAR(40) NOT NULL,
    updated_at VARCHAR(40) NOT NULL,
    KEY idx_apps_pet_id (pet_id),
    KEY idx_apps_user_id (user_id),
    KEY idx_apps_status (status),
    CONSTRAINT fk_apps_pet FOREIGN KEY (pet_id) REFERENCES pets(id) ON DELETE CASCADE,
    CONSTRAINT fk_apps_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS notifications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    type VARCHAR(60) NOT NULL,
    message VARCHAR(500) NOT NULL,
    related_id VARCHAR(64) NULL,
    is_read TINYINT(1) NOT NULL DEFAULT 0,
    created_at VARCHAR(40) NOT NULL,
    KEY idx_notifications_user_id (user_id),
    CONSTRAINT fk_notifications_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS stories (
    id INT AUTO_INCREMENT PRIMARY KEY,
    pet VARCHAR(120) NOT NULL,
    family VARCHAR(150) NOT NULL,
    date VARCHAR(60) NOT NULL,
    img TEXT NOT NULL,
    text TEXT NOT NULL,
    UNIQUE KEY uq_stories_pet_family (pet, family)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS contact_messages (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    email VARCHAR(255) NOT NULL,
    subject VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    created_at VARCHAR(40) NOT NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS newsletter_subscribers (
    id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(255) NOT NULL,
    created_at VARCHAR(40) NOT NULL,
    UNIQUE KEY uq_newsletter_email (email)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS password_resets (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    token VARCHAR(128) NOT NULL,
    expires_at VARCHAR(40) NOT NULL,
    used TINYINT(1) NOT NULL DEFAULT 0,
    created_at VARCHAR(40) NOT NULL,
    UNIQUE KEY uq_password_resets_token (token),
    CONSTRAINT fk_resets_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
];

export async function initializeSchema(db) {
  for (const sql of TABLE_STATEMENTS) {
    await db.query(sql);
  }
}
