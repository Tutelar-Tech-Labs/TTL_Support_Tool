import { db } from "../config/db.js";

async function run() {
  try {
    console.log("=== Starting PM tables migration ===\n");

    // ─── 1. pm_workspaces ──────────────────────────────────────────────────────
    await db.query(`
      CREATE TABLE IF NOT EXISTS pm_workspaces (
        id          INT AUTO_INCREMENT PRIMARY KEY,
        name        VARCHAR(255) NOT NULL,
        slug        VARCHAR(100) NOT NULL UNIQUE,
        description TEXT DEFAULT NULL,
        logo        VARCHAR(500) DEFAULT NULL,
        created_by  INT NOT NULL,
        created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at  DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        archived_at DATETIME DEFAULT NULL,
        FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE RESTRICT
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
    console.log("✓ pm_workspaces");

    // ─── 2. pm_workspace_members ───────────────────────────────────────────────
    await db.query(`
      CREATE TABLE IF NOT EXISTS pm_workspace_members (
        id           INT AUTO_INCREMENT PRIMARY KEY,
        workspace_id INT NOT NULL,
        user_id      INT NOT NULL,
        role         TINYINT DEFAULT 15,
        joined_at    DATETIME DEFAULT CURRENT_TIMESTAMP,
        UNIQUE (workspace_id, user_id),
        FOREIGN KEY (workspace_id) REFERENCES pm_workspaces(id) ON DELETE CASCADE,
        FOREIGN KEY (user_id)      REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
    console.log("✓ pm_workspace_members");

    // ─── 3. pm_projects ────────────────────────────────────────────────────────
    await db.query(`
      CREATE TABLE IF NOT EXISTS pm_projects (
        id               INT AUTO_INCREMENT PRIMARY KEY,
        workspace_id     INT NOT NULL,
        identifier       VARCHAR(12) NOT NULL,
        name             VARCHAR(255) NOT NULL,
        description      TEXT DEFAULT NULL,
        description_html TEXT DEFAULT NULL,
        emoji            VARCHAR(20) DEFAULT '📋',
        cover_image      VARCHAR(500) DEFAULT NULL,
        network          TINYINT DEFAULT 2,
        project_lead     INT DEFAULT NULL,
        default_assignee INT DEFAULT NULL,
        created_by       INT NOT NULL,
        created_at       DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at       DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        archived_at      DATETIME DEFAULT NULL,
        UNIQUE (workspace_id, identifier),
        FOREIGN KEY (workspace_id)     REFERENCES pm_workspaces(id) ON DELETE CASCADE,
        FOREIGN KEY (created_by)       REFERENCES users(id) ON DELETE RESTRICT,
        FOREIGN KEY (project_lead)     REFERENCES users(id) ON DELETE SET NULL,
        FOREIGN KEY (default_assignee) REFERENCES users(id) ON DELETE SET NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
    console.log("✓ pm_projects");

    // ─── 4. pm_project_members ─────────────────────────────────────────────────
    await db.query(`
      CREATE TABLE IF NOT EXISTS pm_project_members (
        id         INT AUTO_INCREMENT PRIMARY KEY,
        project_id INT NOT NULL,
        user_id    INT NOT NULL,
        role       TINYINT DEFAULT 15,
        joined_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
        UNIQUE (project_id, user_id),
        FOREIGN KEY (project_id) REFERENCES pm_projects(id) ON DELETE CASCADE,
        FOREIGN KEY (user_id)    REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
    console.log("✓ pm_project_members");

    // ─── 5. pm_states ──────────────────────────────────────────────────────────
    await db.query(`
      CREATE TABLE IF NOT EXISTS pm_states (
        id         INT AUTO_INCREMENT PRIMARY KEY,
        project_id INT NOT NULL,
        name       VARCHAR(255) NOT NULL,
        color      VARCHAR(7) NOT NULL DEFAULT '#94a3b8',
        slug       VARCHAR(100) DEFAULT NULL,
        sequence   FLOAT DEFAULT 65535,
        group_type ENUM('backlog','unstarted','started','completed','cancelled','triage') NOT NULL,
        is_default TINYINT DEFAULT 0,
        FOREIGN KEY (project_id) REFERENCES pm_projects(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
    console.log("✓ pm_states");

    // ─── 6. pm_labels ──────────────────────────────────────────────────────────
    await db.query(`
      CREATE TABLE IF NOT EXISTS pm_labels (
        id         INT AUTO_INCREMENT PRIMARY KEY,
        project_id INT NOT NULL,
        name       VARCHAR(255) NOT NULL,
        color      VARCHAR(7) DEFAULT '#6b7280',
        parent_id  INT DEFAULT NULL,
        sort_order FLOAT DEFAULT 65535,
        FOREIGN KEY (project_id) REFERENCES pm_projects(id) ON DELETE CASCADE,
        FOREIGN KEY (parent_id)  REFERENCES pm_labels(id) ON DELETE SET NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
    console.log("✓ pm_labels");

    // ─── 7. pm_work_items ──────────────────────────────────────────────────────
    await db.query(`
      CREATE TABLE IF NOT EXISTS pm_work_items (
        id               INT AUTO_INCREMENT PRIMARY KEY,
        project_id       INT NOT NULL,
        workspace_id     INT NOT NULL,
        sequence_id      INT NOT NULL,
        parent_id        INT DEFAULT NULL,
        state_id         INT DEFAULT NULL,
        priority         ENUM('urgent','high','medium','low','none') DEFAULT 'none',
        title            VARCHAR(255) NOT NULL,
        description      TEXT DEFAULT NULL,
        description_html TEXT DEFAULT NULL,
        sort_order       FLOAT DEFAULT 65535,
        start_date       DATE DEFAULT NULL,
        target_date      DATE DEFAULT NULL,
        estimate_points  INT DEFAULT NULL,
        completed_at     DATETIME DEFAULT NULL,
        created_by       INT NOT NULL,
        updated_by       INT DEFAULT NULL,
        created_at       DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at       DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        is_draft         TINYINT DEFAULT 0,
        is_archived      TINYINT DEFAULT 0,
        UNIQUE (project_id, sequence_id),
        INDEX idx_project_state (project_id, state_id),
        FOREIGN KEY (project_id)  REFERENCES pm_projects(id)   ON DELETE CASCADE,
        FOREIGN KEY (workspace_id)REFERENCES pm_workspaces(id) ON DELETE CASCADE,
        FOREIGN KEY (state_id)    REFERENCES pm_states(id)     ON DELETE SET NULL,
        FOREIGN KEY (parent_id)   REFERENCES pm_work_items(id) ON DELETE SET NULL,
        FOREIGN KEY (created_by)  REFERENCES users(id)         ON DELETE RESTRICT,
        FOREIGN KEY (updated_by)  REFERENCES users(id)         ON DELETE SET NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
    console.log("✓ pm_work_items");

    // ─── 8. pm_work_item_assignees ─────────────────────────────────────────────
    await db.query(`
      CREATE TABLE IF NOT EXISTS pm_work_item_assignees (
        work_item_id INT NOT NULL,
        user_id      INT NOT NULL,
        PRIMARY KEY (work_item_id, user_id),
        FOREIGN KEY (work_item_id) REFERENCES pm_work_items(id) ON DELETE CASCADE,
        FOREIGN KEY (user_id)      REFERENCES users(id)         ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
    console.log("✓ pm_work_item_assignees");

    // ─── 9. pm_work_item_labels ────────────────────────────────────────────────
    await db.query(`
      CREATE TABLE IF NOT EXISTS pm_work_item_labels (
        work_item_id INT NOT NULL,
        label_id     INT NOT NULL,
        PRIMARY KEY (work_item_id, label_id),
        FOREIGN KEY (work_item_id) REFERENCES pm_work_items(id) ON DELETE CASCADE,
        FOREIGN KEY (label_id)     REFERENCES pm_labels(id)     ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
    console.log("✓ pm_work_item_labels");

    // ─── 10. pm_cycles ─────────────────────────────────────────────────────────
    await db.query(`
      CREATE TABLE IF NOT EXISTS pm_cycles (
        id          INT AUTO_INCREMENT PRIMARY KEY,
        project_id  INT NOT NULL,
        name        VARCHAR(255) NOT NULL,
        description TEXT DEFAULT NULL,
        start_date  DATE DEFAULT NULL,
        end_date    DATE DEFAULT NULL,
        status      ENUM('draft','started','completed') DEFAULT 'draft',
        view_props  JSON DEFAULT NULL,
        created_by  INT NOT NULL,
        created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at  DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (project_id) REFERENCES pm_projects(id) ON DELETE CASCADE,
        FOREIGN KEY (created_by) REFERENCES users(id)       ON DELETE RESTRICT
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
    console.log("✓ pm_cycles");

    // ─── 11. pm_cycle_work_items ───────────────────────────────────────────────
    await db.query(`
      CREATE TABLE IF NOT EXISTS pm_cycle_work_items (
        cycle_id     INT NOT NULL,
        work_item_id INT NOT NULL,
        created_by   INT NOT NULL,
        created_at   DATETIME DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (cycle_id, work_item_id),
        FOREIGN KEY (cycle_id)     REFERENCES pm_cycles(id)     ON DELETE CASCADE,
        FOREIGN KEY (work_item_id) REFERENCES pm_work_items(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
    console.log("✓ pm_cycle_work_items");

    // ─── 12. pm_modules ────────────────────────────────────────────────────────
    await db.query(`
      CREATE TABLE IF NOT EXISTS pm_modules (
        id               INT AUTO_INCREMENT PRIMARY KEY,
        project_id       INT NOT NULL,
        name             VARCHAR(255) NOT NULL,
        description      TEXT DEFAULT NULL,
        description_html TEXT DEFAULT NULL,
        status           ENUM('backlog','in-progress','paused','completed','cancelled') DEFAULT 'backlog',
        start_date       DATE DEFAULT NULL,
        target_date      DATE DEFAULT NULL,
        view_props       JSON DEFAULT NULL,
        created_by       INT NOT NULL,
        created_at       DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at       DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (project_id) REFERENCES pm_projects(id) ON DELETE CASCADE,
        FOREIGN KEY (created_by) REFERENCES users(id)       ON DELETE RESTRICT
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
    console.log("✓ pm_modules");

    // ─── 13. pm_module_work_items ──────────────────────────────────────────────
    await db.query(`
      CREATE TABLE IF NOT EXISTS pm_module_work_items (
        module_id    INT NOT NULL,
        work_item_id INT NOT NULL,
        created_by   INT NOT NULL,
        created_at   DATETIME DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (module_id, work_item_id),
        FOREIGN KEY (module_id)    REFERENCES pm_modules(id)    ON DELETE CASCADE,
        FOREIGN KEY (work_item_id) REFERENCES pm_work_items(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
    console.log("✓ pm_module_work_items");

    // ─── 14. pm_work_item_comments ─────────────────────────────────────────────
    await db.query(`
      CREATE TABLE IF NOT EXISTS pm_work_item_comments (
        id               INT AUTO_INCREMENT PRIMARY KEY,
        work_item_id     INT NOT NULL,
        comment_html     TEXT NOT NULL,
        comment_stripped TEXT DEFAULT NULL,
        actor_id         INT NOT NULL,
        created_at       DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at       DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (work_item_id) REFERENCES pm_work_items(id) ON DELETE CASCADE,
        FOREIGN KEY (actor_id)     REFERENCES users(id)         ON DELETE RESTRICT
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
    console.log("✓ pm_work_item_comments");

    // ─── 15. pm_activity_log ───────────────────────────────────────────────────
    await db.query(`
      CREATE TABLE IF NOT EXISTS pm_activity_log (
        id             INT AUTO_INCREMENT PRIMARY KEY,
        work_item_id   INT NOT NULL,
        actor_id       INT NOT NULL,
        verb           VARCHAR(50) NOT NULL,
        field          VARCHAR(100) DEFAULT NULL,
        old_value      TEXT DEFAULT NULL,
        new_value      TEXT DEFAULT NULL,
        old_identifier VARCHAR(100) DEFAULT NULL,
        new_identifier VARCHAR(100) DEFAULT NULL,
        epoch          BIGINT DEFAULT NULL,
        created_at     DATETIME DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_activity_work_item (work_item_id),
        FOREIGN KEY (work_item_id) REFERENCES pm_work_items(id) ON DELETE CASCADE,
        FOREIGN KEY (actor_id)     REFERENCES users(id)         ON DELETE RESTRICT
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
    console.log("✓ pm_activity_log");

    // ─── 16. pm_work_item_attachments ──────────────────────────────────────────
    await db.query(`
      CREATE TABLE IF NOT EXISTS pm_work_item_attachments (
        id                  INT AUTO_INCREMENT PRIMARY KEY,
        work_item_id        INT NOT NULL,
        file_name           VARCHAR(500) NOT NULL,
        drive_file_id       VARCHAR(200) DEFAULT NULL,
        drive_view_link     VARCHAR(500) DEFAULT NULL,
        drive_download_link VARCHAR(500) DEFAULT NULL,
        file_type           VARCHAR(100) DEFAULT NULL,
        file_size           INT DEFAULT NULL,
        uploaded_by         INT NOT NULL,
        created_at          DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (work_item_id) REFERENCES pm_work_items(id) ON DELETE CASCADE,
        FOREIGN KEY (uploaded_by)  REFERENCES users(id)         ON DELETE RESTRICT
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
    console.log("✓ pm_work_item_attachments");

    // ─── 17. pm_ticket_links ───────────────────────────────────────────────────
    await db.query(`
      CREATE TABLE IF NOT EXISTS pm_ticket_links (
        id           INT AUTO_INCREMENT PRIMARY KEY,
        work_item_id INT NOT NULL,
        ticket_id    INT NOT NULL,
        created_by   INT NOT NULL,
        created_at   DATETIME DEFAULT CURRENT_TIMESTAMP,
        UNIQUE (work_item_id, ticket_id),
        FOREIGN KEY (work_item_id) REFERENCES pm_work_items(id) ON DELETE CASCADE,
        FOREIGN KEY (ticket_id)    REFERENCES tickets(id)        ON DELETE CASCADE,
        FOREIGN KEY (created_by)   REFERENCES users(id)          ON DELETE RESTRICT
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
    console.log("✓ pm_ticket_links");

    // ─── 18. pm_notifications ──────────────────────────────────────────────────
    await db.query(`
      CREATE TABLE IF NOT EXISTS pm_notifications (
        id           INT AUTO_INCREMENT PRIMARY KEY,
        recipient_id INT NOT NULL,
        actor_id     INT DEFAULT NULL,
        work_item_id INT DEFAULT NULL,
        project_id   INT DEFAULT NULL,
        workspace_id INT DEFAULT NULL,
        verb         VARCHAR(100) NOT NULL,
        message      TEXT NOT NULL,
        is_read      TINYINT DEFAULT 0,
        created_at   DATETIME DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_notifications_recipient (recipient_id, is_read),
        FOREIGN KEY (recipient_id) REFERENCES users(id)            ON DELETE CASCADE,
        FOREIGN KEY (actor_id)     REFERENCES users(id)            ON DELETE SET NULL,
        FOREIGN KEY (work_item_id) REFERENCES pm_work_items(id)    ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
    console.log("✓ pm_notifications");

    console.log("\n=== Migration complete: 18 pm_* tables created ===");
    process.exit(0);
  } catch (error) {
    console.error("\n✗ Migration failed:", error.message);
    console.error(error);
    process.exit(1);
  }
}

run();
