-- Ticket escalation: a second engineer can be attached to a ticket alongside the
-- original assignee. Mirrors the assigned_engineer/engineer_phone/engineer_email
-- columns so the escalated engineer's contact info stays denormalized the same way.
-- The escalated engineer should see the ticket in their own "assigned to me" views,
-- not just get read access to it (that's what the existing `approval` table-backed
-- "Share" flow already covers).

ALTER TABLE tickets
  ADD COLUMN escalated_engineer VARCHAR(255) NULL DEFAULT NULL,
  ADD COLUMN escalated_engineer_phone VARCHAR(50) NULL DEFAULT NULL,
  ADD COLUMN escalated_engineer_email VARCHAR(255) NULL DEFAULT NULL;
