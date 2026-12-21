-- Employee offboarding: relieved employees are archived (kept for history/reporting),
-- never hard-deleted. relieved_at doubles as the "is archived" flag so no extra
-- boolean needs to be kept in sync with it.

ALTER TABLE users
  ADD COLUMN relieved_at DATETIME NULL DEFAULT NULL;
