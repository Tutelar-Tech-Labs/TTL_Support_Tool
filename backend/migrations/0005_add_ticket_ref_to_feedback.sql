-- Adds an optional reference to a specific ticket on 'ticket_batch' feedback
-- rows. Purely informational: the 5-closed-tickets quota in
-- getFeedbackRequirements() still counts cumulatively and does not read this
-- column. It lets the person logging feedback record which ticket prompted
-- it, surfaced in the UI as a dropdown. No UNIQUE constraint — the same
-- ticket can be referenced by more than one feedback entry.

ALTER TABLE customer_feedback
  ADD COLUMN ticket_id INT NULL AFTER pt_project_id,
  ADD COLUMN ticket_number VARCHAR(50) NULL AFTER ticket_id,
  ADD CONSTRAINT fk_cf_ticket FOREIGN KEY (ticket_id) REFERENCES tickets(id) ON DELETE SET NULL;
