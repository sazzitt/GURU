-- Phase 5: Physical Glow-up & Mental Growth Modules

-- Physical Glow-up
CREATE TABLE `workout_plans` (
    `id` VARCHAR(191) NOT NULL,
    `user_id` VARCHAR(191) NOT NULL,
    `day_of_week` INTEGER NOT NULL,
    `title` VARCHAR(120) NOT NULL,
    `focus` VARCHAR(200) NOT NULL,
    `target_duration_mins` INTEGER NOT NULL DEFAULT 45,
    `is_rest_day` BOOLEAN NOT NULL DEFAULT false,
    `exercises` JSON NOT NULL,
    `updated_at` DATETIME(3) NOT NULL,
    UNIQUE INDEX `workout_plans_user_id_day_of_week_key`(`user_id`, `day_of_week`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `workout_sessions` (
    `id` VARCHAR(191) NOT NULL,
    `user_id` VARCHAR(191) NOT NULL,
    `date` CHAR(10) NOT NULL,
    `title` VARCHAR(120) NOT NULL,
    `duration_mins` INTEGER NOT NULL DEFAULT 45,
    `intensity` VARCHAR(32) NOT NULL DEFAULT 'Moderate',
    `notes` TEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    INDEX `workout_sessions_user_id_date_idx`(`user_id`, `date`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `workout_exercises` (
    `id` VARCHAR(191) NOT NULL,
    `session_id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(120) NOT NULL,
    `sets` INTEGER NOT NULL DEFAULT 3,
    `reps` VARCHAR(40) NOT NULL,
    `weight_kg` DOUBLE NULL,
    `notes` VARCHAR(255) NULL,
    `sort_order` INTEGER NOT NULL DEFAULT 0,
    INDEX `workout_exercises_session_id_sort_order_idx`(`session_id`, `sort_order`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `body_measurements` (
    `id` VARCHAR(191) NOT NULL,
    `user_id` VARCHAR(191) NOT NULL,
    `date` CHAR(10) NOT NULL,
    `weight_kg` DOUBLE NULL,
    `chest_cm` DOUBLE NULL,
    `waist_cm` DOUBLE NULL,
    `hips_cm` DOUBLE NULL,
    `arm_cm` DOUBLE NULL,
    `thigh_cm` DOUBLE NULL,
    `notes` VARCHAR(400) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    INDEX `body_measurements_user_id_date_idx`(`user_id`, `date`),
    UNIQUE INDEX `body_measurements_user_id_date_key`(`user_id`, `date`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `nutrition_logs` (
    `id` VARCHAR(191) NOT NULL,
    `user_id` VARCHAR(191) NOT NULL,
    `date` CHAR(10) NOT NULL,
    `protein_grams` INTEGER NOT NULL DEFAULT 0,
    `protein_goal` INTEGER NOT NULL DEFAULT 120,
    `water_liters` DOUBLE NOT NULL DEFAULT 0,
    `water_goal` DOUBLE NOT NULL DEFAULT 3.0,
    `calories` INTEGER NULL,
    `whole_foods` BOOLEAN NOT NULL DEFAULT false,
    `veggies_fruits` BOOLEAN NOT NULL DEFAULT false,
    `low_sugar` BOOLEAN NOT NULL DEFAULT false,
    `notes` VARCHAR(500) NULL,
    `updated_at` DATETIME(3) NOT NULL,
    INDEX `nutrition_logs_user_id_date_idx`(`user_id`, `date`),
    UNIQUE INDEX `nutrition_logs_user_id_date_key`(`user_id`, `date`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `grooming_items` (
    `id` VARCHAR(191) NOT NULL,
    `user_id` VARCHAR(191) NOT NULL,
    `period` ENUM('AM', 'PM', 'WEEKLY') NOT NULL DEFAULT 'AM',
    `label` VARCHAR(140) NOT NULL,
    `category` VARCHAR(40) NOT NULL DEFAULT 'Skincare',
    `sort_order` INTEGER NOT NULL DEFAULT 0,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    INDEX `grooming_items_user_id_period_sort_order_idx`(`user_id`, `period`, `sort_order`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `grooming_logs` (
    `id` VARCHAR(191) NOT NULL,
    `user_id` VARCHAR(191) NOT NULL,
    `item_id` VARCHAR(191) NOT NULL,
    `date` CHAR(10) NOT NULL,
    `completed` BOOLEAN NOT NULL DEFAULT false,
    `updated_at` DATETIME(3) NOT NULL,
    INDEX `grooming_logs_user_id_date_idx`(`user_id`, `date`),
    UNIQUE INDEX `grooming_logs_item_id_date_key`(`item_id`, `date`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `progress_photos` (
    `id` VARCHAR(191) NOT NULL,
    `user_id` VARCHAR(191) NOT NULL,
    `date` CHAR(10) NOT NULL,
    `month_key` CHAR(7) NOT NULL,
    `pose` VARCHAR(40) NOT NULL DEFAULT 'Front',
    `caption` VARCHAR(255) NULL,
    `weight_kg` DOUBLE NULL,
    `mime_type` VARCHAR(40) NOT NULL,
    `size_bytes` INTEGER NOT NULL,
    `storage_key` VARCHAR(255) NOT NULL,
    `original_name` VARCHAR(255) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    INDEX `progress_photos_user_id_month_key_date_idx`(`user_id`, `month_key`, `date`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Mental Growth
CREATE TABLE `mood_logs` (
    `id` VARCHAR(191) NOT NULL,
    `user_id` VARCHAR(191) NOT NULL,
    `date` CHAR(10) NOT NULL,
    `mood` VARCHAR(40) NOT NULL,
    `score` INTEGER NOT NULL DEFAULT 7,
    `triggers` VARCHAR(255) NULL,
    `notes` VARCHAR(1000) NULL,
    `updated_at` DATETIME(3) NOT NULL,
    INDEX `mood_logs_user_id_date_idx`(`user_id`, `date`),
    UNIQUE INDEX `mood_logs_user_id_date_key`(`user_id`, `date`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `meditation_logs` (
    `id` VARCHAR(191) NOT NULL,
    `user_id` VARCHAR(191) NOT NULL,
    `date` CHAR(10) NOT NULL,
    `duration_mins` INTEGER NOT NULL,
    `style` VARCHAR(60) NOT NULL DEFAULT 'Breathwork',
    `notes` VARCHAR(500) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    INDEX `meditation_logs_user_id_date_idx`(`user_id`, `date`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `reading_books` (
    `id` VARCHAR(191) NOT NULL,
    `user_id` VARCHAR(191) NOT NULL,
    `title` VARCHAR(160) NOT NULL,
    `author` VARCHAR(120) NOT NULL,
    `total_pages` INTEGER NOT NULL,
    `current_page` INTEGER NOT NULL DEFAULT 0,
    `status` ENUM('READING', 'COMPLETED', 'PAUSED') NOT NULL DEFAULT 'READING',
    `category` VARCHAR(50) NOT NULL DEFAULT 'Non-fiction',
    `notes` VARCHAR(600) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    INDEX `reading_books_user_id_status_idx`(`user_id`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `speaking_logs` (
    `id` VARCHAR(191) NOT NULL,
    `user_id` VARCHAR(191) NOT NULL,
    `date` CHAR(10) NOT NULL,
    `duration_mins` INTEGER NOT NULL,
    `topic` VARCHAR(160) NOT NULL,
    `confidence` INTEGER NOT NULL DEFAULT 3,
    `notes` VARCHAR(500) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    INDEX `speaking_logs_user_id_date_idx`(`user_id`, `date`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `journal_entries` (
    `id` VARCHAR(191) NOT NULL,
    `user_id` VARCHAR(191) NOT NULL,
    `date` CHAR(10) NOT NULL,
    `title` VARCHAR(160) NOT NULL,
    `content` TEXT NOT NULL,
    `mood` VARCHAR(40) NULL,
    `tags` VARCHAR(200) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    INDEX `journal_entries_user_id_date_created_at_idx`(`user_id`, `date`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `screen_time_logs` (
    `id` VARCHAR(191) NOT NULL,
    `user_id` VARCHAR(191) NOT NULL,
    `date` CHAR(10) NOT NULL,
    `total_minutes` INTEGER NOT NULL,
    `goal_minutes` INTEGER NOT NULL DEFAULT 180,
    `screen_free_morning` BOOLEAN NOT NULL DEFAULT false,
    `screen_free_night` BOOLEAN NOT NULL DEFAULT false,
    `notes` VARCHAR(400) NULL,
    `updated_at` DATETIME(3) NOT NULL,
    INDEX `screen_time_logs_user_id_date_idx`(`user_id`, `date`),
    UNIQUE INDEX `screen_time_logs_user_id_date_key`(`user_id`, `date`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `weekly_reflections` (
    `id` VARCHAR(191) NOT NULL,
    `user_id` VARCHAR(191) NOT NULL,
    `week_key` CHAR(8) NOT NULL,
    `wins` TEXT NOT NULL,
    `challenges` TEXT NOT NULL,
    `lessons` TEXT NOT NULL,
    `next_week_focus` TEXT NOT NULL,
    `rating` INTEGER NOT NULL DEFAULT 4,
    `updated_at` DATETIME(3) NOT NULL,
    INDEX `weekly_reflections_user_id_week_key_idx`(`user_id`, `week_key`),
    UNIQUE INDEX `weekly_reflections_user_id_week_key_key`(`user_id`, `week_key`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Foreign Keys
ALTER TABLE `workout_plans` ADD CONSTRAINT `workout_plans_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `workout_sessions` ADD CONSTRAINT `workout_sessions_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `workout_exercises` ADD CONSTRAINT `workout_exercises_session_id_fkey` FOREIGN KEY (`session_id`) REFERENCES `workout_sessions`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `body_measurements` ADD CONSTRAINT `body_measurements_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `nutrition_logs` ADD CONSTRAINT `nutrition_logs_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `grooming_items` ADD CONSTRAINT `grooming_items_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `grooming_logs` ADD CONSTRAINT `grooming_logs_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `grooming_logs` ADD CONSTRAINT `grooming_logs_item_id_fkey` FOREIGN KEY (`item_id`) REFERENCES `grooming_items`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `progress_photos` ADD CONSTRAINT `progress_photos_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `mood_logs` ADD CONSTRAINT `mood_logs_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `meditation_logs` ADD CONSTRAINT `meditation_logs_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `reading_books` ADD CONSTRAINT `reading_books_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `speaking_logs` ADD CONSTRAINT `speaking_logs_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `journal_entries` ADD CONSTRAINT `journal_entries_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `screen_time_logs` ADD CONSTRAINT `screen_time_logs_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `weekly_reflections` ADD CONSTRAINT `weekly_reflections_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
