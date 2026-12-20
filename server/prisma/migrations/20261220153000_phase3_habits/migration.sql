-- Phase 3: Habit Management, Schedules, Rest Days, Close-Day & Audit Logs

-- Alter habits table
DROP INDEX `habits_user_id_sort_order_idx` ON `habits`;

ALTER TABLE `habits`
    DROP COLUMN `pillar`,
    DROP COLUMN `is_active`,
    ADD COLUMN `description` VARCHAR(400) NULL AFTER `label`,
    ADD COLUMN `category` ENUM('Fitness', 'Mental', 'Academic', 'AI_ML', 'Personal') NOT NULL DEFAULT 'Personal' AFTER `description`,
    ADD COLUMN `is_rest_exempt` BOOLEAN NOT NULL DEFAULT false AFTER `sort_order`,
    ADD COLUMN `is_archived` BOOLEAN NOT NULL DEFAULT false AFTER `is_rest_exempt`,
    ADD COLUMN `archived_at` DATETIME(3) NULL AFTER `is_archived`,
    ADD COLUMN `archived_date` CHAR(10) NULL AFTER `archived_at`;

CREATE INDEX `habits_user_id_is_archived_sort_order_idx` ON `habits`(`user_id`, `is_archived`, `sort_order`);

-- Create habit_schedules table
CREATE TABLE `habit_schedules` (
    `id` VARCHAR(191) NOT NULL,
    `habit_id` VARCHAR(191) NOT NULL,
    `type` ENUM('DAILY', 'WEEKLY', 'CUSTOM') NOT NULL DEFAULT 'DAILY',
    `days_of_week` JSON NOT NULL,
    `interval_days` INTEGER NULL,
    `start_date` CHAR(10) NOT NULL,
    `end_date` CHAR(10) NULL,
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `habit_schedules_habit_id_key`(`habit_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `habit_schedules` ADD CONSTRAINT `habit_schedules_habit_id_fkey` FOREIGN KEY (`habit_id`) REFERENCES `habits`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- Alter habit_logs table
ALTER TABLE `habit_logs`
    ADD COLUMN `completed_at` DATETIME(3) NULL AFTER `completed`,
    ADD COLUMN `note` VARCHAR(300) NULL AFTER `completed_at`,
    ADD COLUMN `edit_count` INTEGER NOT NULL DEFAULT 1 AFTER `note`,
    ADD COLUMN `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) AFTER `edit_count`;

-- Alter daily_check_ins table
ALTER TABLE `daily_check_ins`
    ADD COLUMN `notes` TEXT NOT NULL AFTER `reflection`,
    ADD COLUMN `is_rest_day` BOOLEAN NOT NULL DEFAULT false AFTER `notes`,
    ADD COLUMN `status` ENUM('OPEN', 'CLOSED') NOT NULL DEFAULT 'OPEN' AFTER `is_rest_day`,
    ADD COLUMN `closed_at` DATETIME(3) NULL AFTER `status`,
    ADD COLUMN `reopened_count` INTEGER NOT NULL DEFAULT 0 AFTER `closed_at`,
    ADD COLUMN `revision` INTEGER NOT NULL DEFAULT 1 AFTER `reopened_count`;

-- Create audit_logs table
CREATE TABLE `audit_logs` (
    `id` VARCHAR(191) NOT NULL,
    `user_id` VARCHAR(191) NOT NULL,
    `entity_type` VARCHAR(40) NOT NULL,
    `entity_id` VARCHAR(64) NOT NULL,
    `date` CHAR(10) NULL,
    `action` VARCHAR(60) NOT NULL,
    `summary` VARCHAR(255) NOT NULL,
    `before` JSON NULL,
    `after` JSON NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `audit_logs_user_id_date_created_at_idx`(`user_id`, `date`, `created_at`),
    INDEX `audit_logs_user_id_entity_type_entity_id_idx`(`user_id`, `entity_type`, `entity_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `audit_logs` ADD CONSTRAINT `audit_logs_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
