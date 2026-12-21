-- Customer feedback compliance tracking.
--
-- Two independent requirements, both represented by rows in this one table,
-- distinguished by `type`:
--   - 'ticket_batch': every 5 closed tickets an engineer accumulates in a fiscal
--     quarter (Apr-Mar) requires 1 feedback entry, due within that same quarter.
--     Not tied to a specific ticket — it's a cumulative quality-check gesture —
--     so it's tagged with `fiscal_quarter` + `engineer_name` rather than a ticket id.
--     Multiple rows can exist for the same engineer+quarter (quota can be >1).
--   - 'project' / 'poc': every project/POC that reaches overall_status='Completed'
--     requires exactly 1 feedback entry, tied to `pt_project_id`.
--
-- Compliance (how many are owed vs submitted) is computed on read from existing
-- ticket/pt_projects data rather than pre-generated here, so nothing goes stale
-- if a ticket is reassigned or a project's status changes later.
--
-- type VARCHAR (not ENUM) and status values stored as plain strings, matching the
-- rest of this schema's house style (see 0001_add_project_tracker_schema.sql).

CREATE TABLE customer_feedback (
  id INT AUTO_INCREMENT PRIMARY KEY,
  type VARCHAR(20) NOT NULL, -- 'ticket_batch' | 'project' | 'poc'

  -- Who this feedback counts toward: the ticket-quota owner (assigned engineer)
  -- or the project/POC owner. Stored by name, matching tickets.assigned_engineer's
  -- existing name-based (not FK) convention.
  engineer_name VARCHAR(255) NOT NULL,

  -- Only set for type='ticket_batch', e.g. 'FY2025-26 Q3'.
  fiscal_quarter VARCHAR(20) NULL,

  -- Only set for type='project'/'poc'. UNIQUE (MySQL ignores NULLs in unique
  -- indexes) so a completed project/POC can have at most one feedback row.
  pt_project_id INT NULL,

  customer_id INT NULL,
  customer_name VARCHAR(255) NULL,

  rating TINYINT NOT NULL,
  comments TEXT NULL,

  proof_file_name VARCHAR(255) NULL,
  proof_file_path VARCHAR(500) NULL,

  submitted_by INT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT chk_cf_rating CHECK (rating BETWEEN 1 AND 5),
  CONSTRAINT uniq_cf_project UNIQUE (pt_project_id),
  CONSTRAINT fk_cf_project FOREIGN KEY (pt_project_id) REFERENCES pt_projects(id) ON DELETE CASCADE,
  CONSTRAINT fk_cf_customer FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL,
  CONSTRAINT fk_cf_submitted_by FOREIGN KEY (submitted_by) REFERENCES users(id) ON DELETE SET NULL
);

CREATE INDEX idx_cf_engineer_quarter ON customer_feedback (engineer_name, fiscal_quarter);
