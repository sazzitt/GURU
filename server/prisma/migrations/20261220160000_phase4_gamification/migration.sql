-- Phase 4: Streaks, XP Ledger, and Achievements

-- Create xp_transactions table with unique anti-duplicate reward constraint
CREATE TABLE `xp_transactions` (
    `id` VARCHAR(191) NOT NULL,
    `user_id` VARCHAR(191) NOT NULL,
    `amount` INTEGER NOT NULL,
    `source_type` ENUM('HABIT_COMPLETION', 'WORKOUT_COMPLETION', 'STUDY_SESSION', 'AI_ML_LESSON', 'DAILY_CHECK_IN', 'WEEKLY_TARGET') NOT NULL,
    `source_key` VARCHAR(120) NOT NULL,
    `date` CHAR(10) NOT NULL,
    `description` VARCHAR(255) NOT NULL,
    `metadata` JSON NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `xp_transactions_user_id_date_created_at_idx`(`user_id`, `date`, `created_at`),
    UNIQUE INDEX `xp_transactions_user_id_source_type_source_key_key`(`user_id`, `source_type`, `source_key`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `xp_transactions` ADD CONSTRAINT `xp_transactions_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- Create user_achievements table with unique unlock constraint
CREATE TABLE `user_achievements` (
    `id` VARCHAR(191) NOT NULL,
    `user_id` VARCHAR(191) NOT NULL,
    `code` VARCHAR(60) NOT NULL,
    `unlocked_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `seen_at` DATETIME(3) NULL,
    `metadata` JSON NULL,

    INDEX `user_achievements_user_id_unlocked_at_idx`(`user_id`, `unlocked_at`),
    UNIQUE INDEX `user_achievements_user_id_code_key`(`user_id`, `code`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `user_achievements` ADD CONSTRAINT `user_achievements_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
