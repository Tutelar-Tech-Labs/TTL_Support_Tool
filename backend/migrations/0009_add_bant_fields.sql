ALTER TABLE sales_stage_1
  ADD COLUMN bant_budget VARCHAR(255) NULL AFTER rant_date,
  ADD COLUMN bant_authority VARCHAR(255) NULL AFTER bant_budget,
  ADD COLUMN bant_need VARCHAR(255) NULL AFTER bant_authority,
  ADD COLUMN bant_timeline VARCHAR(255) NULL AFTER bant_need;
