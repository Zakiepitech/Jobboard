CREATE DATABASE-- Task 01 — Base minimale Job Ads (MySQL 8+)

-- 0) Base
CREATE DATABASE IF NOT EXISTS job_board_task01
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_0900_ai_ci;
USE job_board_task01;

-- 1) Entreprises
CREATE TABLE companies (
  company_id   INT AUTO_INCREMENT PRIMARY KEY,
  name         VARCHAR(200) NOT NULL,
  website      VARCHAR(255),
  country      VARCHAR(120),
  created_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_company (name, country)
) ENGINE=InnoDB;

-- 2) Personnes (recruteur·se, hiring manager, candidat·e…)
CREATE TABLE people (
  person_id    INT AUTO_INCREMENT PRIMARY KEY,
  company_id   INT NULL,
  first_name   VARCHAR(120) NOT NULL,
  last_name    VARCHAR(120) NOT NULL,
  email        VARCHAR(255) NOT NULL,
  role         ENUM('recruiter','hiring_manager','candidate','other') NOT NULL DEFAULT 'other',
  phone        VARCHAR(60),
  created_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_people_email (email),
  CONSTRAINT fk_people_company
    FOREIGN KEY (company_id) REFERENCES companies(company_id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB;

-- 3) Annonces (advertisements)
CREATE TABLE advertisements (
  ad_id            INT AUTO_INCREMENT PRIMARY KEY,
  company_id       INT NOT NULL,
  title            VARCHAR(200) NOT NULL,
  description_text TEXT,
  employment_type  ENUM('full_time','part_time','contract','internship','temporary') NOT NULL,
  location_type    ENUM('onsite','hybrid','remote') NOT NULL DEFAULT 'onsite',
  city             VARCHAR(120),
  country          VARCHAR(120),
  is_active        TINYINT(1) NOT NULL DEFAULT 1,
  posted_at        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  closes_at        DATETIME NULL,
  CONSTRAINT fk_ads_company
    FOREIGN KEY (company_id) REFERENCES companies(company_id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

-- 3bis) Personnes en charge d’une annonce (facultatif mais utile)
CREATE TABLE ad_contacts (
  ad_id        INT NOT NULL,
  person_id    INT NOT NULL,
  contact_role ENUM('owner','recruiter','hiring_manager','reviewer') NOT NULL DEFAULT 'owner',
  PRIMARY KEY (ad_id, person_id),
  CONSTRAINT fk_ac_ad     FOREIGN KEY (ad_id)     REFERENCES advertisements(ad_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_ac_person FOREIGN KEY (person_id) REFERENCES people(person_id)      ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

-- 4) Candidatures + historique (emails envoyés, notes, etc.)
CREATE TABLE applications (
  application_id INT AUTO_INCREMENT PRIMARY KEY,
  ad_id          INT NOT NULL,
  candidate_id   INT NOT NULL, -- people.person_id (role='candidate')
  status         ENUM('applied','screening','interview','offer','hired','rejected','withdrawn') NOT NULL DEFAULT 'applied',
  source         ENUM('email','website','referral','agency','other') DEFAULT 'website',
  resume_url     VARCHAR(255),
  applied_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_application (ad_id, candidate_id),
  CONSTRAINT fk_app_ad        FOREIGN KEY (ad_id)        REFERENCES advertisements(ad_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_app_candidate FOREIGN KEY (candidate_id) REFERENCES people(person_id)        ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE application_events (
  event_id       INT AUTO_INCREMENT PRIMARY KEY,
  application_id INT NOT NULL,
  created_by     INT NULL,   -- une personne (recruteur/hiring manager) à l’origine de l’action
  event_type     ENUM('email_sent','note','status_change','interview','call','meeting','file_added') NOT NULL,
  event_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  subject        VARCHAR(255), -- pour les emails / réunions
  note           TEXT,         -- contenu libre: email, compte-rendu, etc.
  payload        JSON,         -- détails optionnels (message_id, pièces jointes, etc.)
  CONSTRAINT fk_ae_app     FOREIGN KEY (application_id) REFERENCES applications(application_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_ae_creator FOREIGN KEY (created_by)     REFERENCES people(person_id)           ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB;

-- Index utiles (minimaux)
CREATE INDEX idx_ads_company ON advertisements(company_id, is_active, posted_at);
CREATE INDEX idx_app_ad_status ON applications(ad_id, status);
CREATE INDEX idx_events_app_time ON application_events(application_id, event_at);
