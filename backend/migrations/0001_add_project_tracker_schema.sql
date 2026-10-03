-- Project & POC Tracker (V1) — template-based tracker living alongside (not replacing)
-- the existing /pm Jira-style module. Tables are prefixed `pt_` to avoid any collision
-- with `pm_*` (issue tracker) and `customers` / `users` (existing master data, reused
-- here by FK rather than duplicated).
--
-- Status columns are VARCHAR (not ENUM) on purpose — requirement #9 asks for status
-- values to be "configurable where practical" without a schema change.

-- ─── Templates (reference/baseline layer — editing a project never touches these) ───

CREATE TABLE pt_templates (
  id INT AUTO_INCREMENT PRIMARY KEY,
  type VARCHAR(20) NOT NULL DEFAULT 'project', -- 'project' | 'poc'
  name VARCHAR(150) NOT NULL,
  technology VARCHAR(150),
  description TEXT,
  created_by INT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_pt_templates_created_by FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE pt_template_milestones (
  id INT AUTO_INCREMENT PRIMARY KEY,
  template_id INT NOT NULL,
  title VARCHAR(200) NOT NULL,
  description TEXT,
  sequence INT NOT NULL DEFAULT 0,
  CONSTRAINT fk_ptm_template FOREIGN KEY (template_id) REFERENCES pt_templates(id) ON DELETE CASCADE
);

CREATE TABLE pt_template_tasks (
  id INT AUTO_INCREMENT PRIMARY KEY,
  template_milestone_id INT NOT NULL,
  title VARCHAR(200) NOT NULL,
  description TEXT,
  default_estimated_days INT NULL,
  sequence INT NOT NULL DEFAULT 0,
  CONSTRAINT fk_ptt_milestone FOREIGN KEY (template_milestone_id) REFERENCES pt_template_milestones(id) ON DELETE CASCADE
);

CREATE TABLE pt_template_prerequisites (
  id INT AUTO_INCREMENT PRIMARY KEY,
  template_task_id INT NOT NULL,
  title VARCHAR(200) NOT NULL,
  required_data TEXT,
  sequence INT NOT NULL DEFAULT 0,
  CONSTRAINT fk_ptp_task FOREIGN KEY (template_task_id) REFERENCES pt_template_tasks(id) ON DELETE CASCADE
);

CREATE TABLE pt_template_discovery_questions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  template_id INT NOT NULL,
  category VARCHAR(100),
  question TEXT NOT NULL,
  required TINYINT(1) NOT NULL DEFAULT 0,
  sequence INT NOT NULL DEFAULT 0,
  CONSTRAINT fk_ptdq_template FOREIGN KEY (template_id) REFERENCES pt_templates(id) ON DELETE CASCADE
);

CREATE TABLE pt_template_golive_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  template_id INT NOT NULL,
  sequence INT NOT NULL DEFAULT 0,
  activity VARCHAR(200) NOT NULL,
  description TEXT,
  CONSTRAINT fk_ptgi_template FOREIGN KEY (template_id) REFERENCES pt_templates(id) ON DELETE CASCADE
);

-- ─── Live projects / POCs (instance layer — created from a template, then freely edited) ───

CREATE TABLE pt_projects (
  id INT AUTO_INCREMENT PRIMARY KEY,
  type VARCHAR(20) NOT NULL DEFAULT 'project', -- 'project' | 'poc'
  name VARCHAR(200) NOT NULL,
  customer_id INT NULL,
  template_id INT NULL,
  technology VARCHAR(150),
  project_owner_id INT NULL,
  internal_sales_owner_id INT NULL,
  start_date DATE NULL,
  current_phase VARCHAR(100),
  overall_status VARCHAR(50) NOT NULL DEFAULT 'Not Started',
  overall_progress INT NOT NULL DEFAULT 0,

  -- Contact info is a point-in-time snapshot pulled from customer_contacts at
  -- selection time (never written back to the customer master), plus an optional
  -- reference id so the UI can offer "refresh from customer record".
  customer_contact_id INT NULL,
  customer_contact_name VARCHAR(150), customer_contact_email VARCHAR(150), customer_contact_phone VARCHAR(50),
  technical_contact_id INT NULL,
  technical_contact_name VARCHAR(150), technical_contact_email VARCHAR(150), technical_contact_phone VARCHAR(50),
  security_contact_id INT NULL,
  security_contact_name VARCHAR(150), security_contact_email VARCHAR(150), security_contact_phone VARCHAR(50),
  management_contact_id INT NULL,
  management_contact_name VARCHAR(150), management_contact_email VARCHAR(150), management_contact_phone VARCHAR(50),
  oem_vendor_contact VARCHAR(200),

  created_by INT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  CONSTRAINT fk_ptp_customer FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL,
  CONSTRAINT fk_ptp_template FOREIGN KEY (template_id) REFERENCES pt_templates(id) ON DELETE SET NULL,
  CONSTRAINT fk_ptp_owner FOREIGN KEY (project_owner_id) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_ptp_sales_owner FOREIGN KEY (internal_sales_owner_id) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_ptp_created_by FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_ptp_cc FOREIGN KEY (customer_contact_id) REFERENCES customer_contacts(id) ON DELETE SET NULL,
  CONSTRAINT fk_ptp_tc FOREIGN KEY (technical_contact_id) REFERENCES customer_contacts(id) ON DELETE SET NULL,
  CONSTRAINT fk_ptp_sc FOREIGN KEY (security_contact_id) REFERENCES customer_contacts(id) ON DELETE SET NULL,
  CONSTRAINT fk_ptp_mc FOREIGN KEY (management_contact_id) REFERENCES customer_contacts(id) ON DELETE SET NULL
);

CREATE TABLE pt_milestones (
  id INT AUTO_INCREMENT PRIMARY KEY,
  project_id INT NOT NULL,
  title VARCHAR(200) NOT NULL,
  description TEXT,
  sequence INT NOT NULL DEFAULT 0,
  status VARCHAR(50) NOT NULL DEFAULT 'Not Started',
  start_date DATE NULL,
  estimated_days INT NULL,
  actual_completion DATE NULL,
  progress INT NOT NULL DEFAULT 0,
  remarks TEXT,
  CONSTRAINT fk_ptmi_project FOREIGN KEY (project_id) REFERENCES pt_projects(id) ON DELETE CASCADE
);

CREATE TABLE pt_tasks (
  id INT AUTO_INCREMENT PRIMARY KEY,
  milestone_id INT NOT NULL,
  title VARCHAR(200) NOT NULL,
  description TEXT,
  sequence INT NOT NULL DEFAULT 0,
  assigned_to INT NULL,
  status VARCHAR(50) NOT NULL DEFAULT 'Not Started',
  start_date DATE NULL,
  estimated_days INT NULL,
  actual_completion DATE NULL,
  remarks TEXT,
  reference_url VARCHAR(500),
  CONSTRAINT fk_ptt2_milestone FOREIGN KEY (milestone_id) REFERENCES pt_milestones(id) ON DELETE CASCADE,
  CONSTRAINT fk_ptt2_assignee FOREIGN KEY (assigned_to) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE pt_prerequisites (
  id INT AUTO_INCREMENT PRIMARY KEY,
  task_id INT NOT NULL,
  title VARCHAR(200) NOT NULL,
  required_data TEXT,
  reference_url VARCHAR(500),
  status VARCHAR(50) NOT NULL DEFAULT 'Pending',
  remarks TEXT,
  sequence INT NOT NULL DEFAULT 0,
  CONSTRAINT fk_ptpr_task FOREIGN KEY (task_id) REFERENCES pt_tasks(id) ON DELETE CASCADE
);

CREATE TABLE pt_discovery_questions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  project_id INT NOT NULL,
  category VARCHAR(100),
  question TEXT NOT NULL,
  required TINYINT(1) NOT NULL DEFAULT 0,
  response TEXT,
  status VARCHAR(50) NOT NULL DEFAULT 'Pending',
  remarks TEXT,
  evidence_url VARCHAR(500),
  sequence INT NOT NULL DEFAULT 0,
  CONSTRAINT fk_ptdq2_project FOREIGN KEY (project_id) REFERENCES pt_projects(id) ON DELETE CASCADE
);

CREATE TABLE pt_questions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  project_id INT NOT NULL,
  question_date DATE NULL,
  question TEXT NOT NULL,
  raised_by VARCHAR(150),
  assigned_to INT NULL,
  status VARCHAR(50) NOT NULL DEFAULT 'Open',
  response TEXT,
  remarks TEXT,
  CONSTRAINT fk_ptq_project FOREIGN KEY (project_id) REFERENCES pt_projects(id) ON DELETE CASCADE,
  CONSTRAINT fk_ptq_assignee FOREIGN KEY (assigned_to) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE pt_tac_cases (
  id INT AUTO_INCREMENT PRIMARY KEY,
  project_id INT NOT NULL,
  tac_case_number VARCHAR(100),
  date_opened DATE NULL,
  issue TEXT,
  severity VARCHAR(50),
  assigned_to INT NULL,
  status VARCHAR(50) NOT NULL DEFAULT 'Open',
  tac_recommendation TEXT,
  next_action TEXT,
  remarks TEXT,
  CONSTRAINT fk_pttc_project FOREIGN KEY (project_id) REFERENCES pt_projects(id) ON DELETE CASCADE,
  CONSTRAINT fk_pttc_assignee FOREIGN KEY (assigned_to) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE pt_golive_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  project_id INT NOT NULL,
  sequence INT NOT NULL DEFAULT 0,
  activity VARCHAR(200) NOT NULL,
  owner_id INT NULL,
  planned_date DATE NULL,
  status VARCHAR(50) NOT NULL DEFAULT 'Not Started',
  actual_date DATE NULL,
  remarks TEXT,
  evidence_url VARCHAR(500),
  CONSTRAINT fk_ptgi2_project FOREIGN KEY (project_id) REFERENCES pt_projects(id) ON DELETE CASCADE,
  CONSTRAINT fk_ptgi2_owner FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE SET NULL
);
