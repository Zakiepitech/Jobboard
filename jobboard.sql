CREATE DATABASE jobboard;

USE jobboard;

DROP TABLE IF EXISTS advertissement;
DROP TABLE IF EXISTS companies;

CREATE TABLE companies (
id INTEGER NOT NULL AUTO_INCREMENT PRIMARY KEY,
name VARCHAR(100) NOT NULL UNIQUE,
city VARCHAR(100) NULL
);

CREATE TABLE people (
    id INTEGER NOT NULL AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100),
    email VARCHAR(100) NOT NULL UNIQUE,
    role VARCHAR(100)
);

CREATE TABLE advertissement (
    id INTEGER NOT NULL AUTO_INCREMENT PRIMARY KEY,
    company_id  INT NOT NULL,
    title VARCHAR(100) NOT NULL,
    description TEXT NOT NULL,
    address VARCHAR(100),
    salary INT NULL
);

CREATE TABLE applications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  ad_id INT NOT NULL,          -- annnonce concernée
  person_id INT NULL,              -- NULL si pas connecté
  applicant_name VARCHAR(100) NULL,     -- utilisé si person_id IS NULL
  applicant_email VARCHAR(190) NULL,     -- idem
  message TEXT,
  status VARCHAR(20) NOT NULL DEFAULT 'new',  -- new/sent/read/archived...
  email_sent TINYINT(1) NOT NULL DEFAULT 0,       -- 0/1 : un mail a été envoyé ?
  email_count INT NOT NULL DEFAULT 0

);

ALTER TABLE advertissement
  ADD CONSTRAINT fk_ad_company
  FOREIGN KEY (company_id) REFERENCES companies(id)
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE advertissement
  ADD COLUMN contract_type VARCHAR(50) NOT NULL DEFAULT 'CDI',
  ADD COLUMN published_date DATETIME DEFAULT CURRENT_TIMESTAMP,
  ADD COLUMN category VARCHAR(100),
  ADD COLUMN experience_level VARCHAR(50);



ALTER TABLE applications
  ADD CONSTRAINT fk_app_ad
  FOREIGN KEY (ad_id) REFERENCES advertissement(id)
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE applications
  ADD CONSTRAINT fk_app_person
  FOREIGN KEY (person_id) REFERENCES people(id)
  ON DELETE SET NULL ON UPDATE CASCADE;