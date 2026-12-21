CREATE TABLE pt_guidelines (
  id INT AUTO_INCREMENT PRIMARY KEY,
  content TEXT NULL,
  updated_by INT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_pt_guidelines_user FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL
);

INSERT INTO pt_guidelines (id, content) VALUES (1, '');
