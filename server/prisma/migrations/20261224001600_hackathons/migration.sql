-- Hackathons Tracker

CREATE TABLE `hackathons` (
    `id` VARCHAR(191) NOT NULL,
    `user_id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(180) NOT NULL,
    `organizer` VARCHAR(140) NULL,
    `mode` ENUM('ONLINE', 'OFFLINE', 'HYBRID') NOT NULL DEFAULT 'ONLINE',
    `location` VARCHAR(140) NULL,
    `team_name` VARCHAR(120) NULL,
    `registration_deadline` CHAR(10) NOT NULL,
    `registration_time` CHAR(5) NULL,
    `event_date` CHAR(10) NULL,
    `registration_url` VARCHAR(500) NULL,
    `status` ENUM('UPCOMING', 'REGISTERED', 'IN_PROGRESS', 'WON', 'FINALIST', 'ELIMINATED', 'WITHDRAWN') NOT NULL DEFAULT 'UPCOMING',
    `result_rank` VARCHAR(80) NULL,
    `eliminated_round` VARCHAR(100) NULL,
    `prize` VARCHAR(120) NULL,
    `result_note` VARCHAR(600) NULL,
    `rounds` JSON NOT NULL,
    `notes` TEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    INDEX `hackathons_user_id_status_registration_deadline_idx`(`user_id`, `status`, `registration_deadline`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `hackathons` ADD CONSTRAINT `hackathons_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
