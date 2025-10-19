-- jobboard.sql (propre & idempotent)

DROP DATABASE IF EXISTS jobboard;
CREATE DATABASE jobboard CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
USE jobboard;

-- Tables
CREATE TABLE companies (
  id   INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  city VARCHAR(100) NULL
) ENGINE=InnoDB;

CREATE TABLE people (
  id    INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name  VARCHAR(100),
  email VARCHAR(100) NOT NULL UNIQUE,
  role  VARCHAR(100)
) ENGINE=InnoDB;

CREATE TABLE advertissement (
  id               INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  company_id       INT NOT NULL,
  title            VARCHAR(100) NOT NULL,
  description      TEXT NOT NULL,
  address          VARCHAR(100),
  salary           INT NULL,
  contract_type    VARCHAR(50) NOT NULL DEFAULT 'CDI',
  published_date   DATETIME DEFAULT CURRENT_TIMESTAMP,
  category         VARCHAR(100),
  experience_level VARCHAR(50)
) ENGINE=InnoDB;

CREATE TABLE applications (
  id              INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  ad_id           INT NOT NULL,
  person_id       INT NULL,
  applicant_name  VARCHAR(100) NULL,
  applicant_email VARCHAR(190) NULL,
  message         TEXT,
  status          VARCHAR(20) NOT NULL DEFAULT 'new',
  email_sent      TINYINT(1)   NOT NULL DEFAULT 0,
  email_count     INT          NOT NULL DEFAULT 0
) ENGINE=InnoDB;

-- Clés étrangères
ALTER TABLE advertissement
  ADD CONSTRAINT fk_ad_company
  FOREIGN KEY (company_id) REFERENCES companies(id)
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE applications
  ADD CONSTRAINT fk_app_ad
  FOREIGN KEY (ad_id) REFERENCES advertissement(id)
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE applications
  ADD CONSTRAINT fk_app_person
  FOREIGN KEY (person_id) REFERENCES people(id)
  ON DELETE SET NULL ON UPDATE CASCADE;
  ALTER TABLE people
  ADD COLUMN password_hash VARCHAR(255) NOT NULL AFTER email,
  ADD COLUMN phone VARCHAR(30) NULL AFTER password_hash;

  ALTER TABLE people
  ADD COLUMN password_hash VARCHAR(255) NOT NULL AFTER email,
  ADD COLUMN phone VARCHAR(30) NULL AFTER password_hash;


-- Données de démo
INSERT INTO companies (name, city) VALUES
('Amazon', 'Paris'),
('SNCF', 'Lyon'),
('McDonald''s', 'Marseille');

INSERT INTO advertissement (company_id, title, description, address, salary, contract_type, category, experience_level)
VALUES
(1, 'Livreur Amazon',  'Préparer et livrer les colis dans les délais', 'Paris',     1800, 'CDI', 'Logistique', 'Débutant'),
(2, 'Conducteur de train', 'Conduire le train entre deux gares',         'Lyon',      2500, 'CDI', 'Transport',  'Confirmé'),
(3, 'Manager McDo',    'Gérer une équipe et les commandes',              'Marseille', 2200, 'CDI', 'Restauration','Junior');
