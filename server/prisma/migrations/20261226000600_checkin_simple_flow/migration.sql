-- CreateTable
CREATE TABLE `checkin_profile` (
    `user_id` VARCHAR(191) NOT NULL,
    `sleep_goal_hours` DOUBLE NOT NULL DEFAULT 7,
    `setup_complete` BOOLEAN NOT NULL DEFAULT false,
    `updated_at` DATETIME(3) NOT NULL,

    PRIMARY KEY (`user_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `daily_checkin` (
    `id` VARCHAR(191) NOT NULL,
    `user_id` VARCHAR(191) NOT NULL,
    `checkin_date` CHAR(10) NOT NULL,
    `planned_done` BOOLEAN NOT NULL DEFAULT false,
    `sleep_done` BOOLEAN NOT NULL DEFAULT false,
    `water_done` BOOLEAN NOT NULL DEFAULT false,
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `daily_checkin_user_id_checkin_date_idx`(`user_id`, `checkin_date`),
    UNIQUE INDEX `daily_checkin_user_id_checkin_date_key`(`user_id`, `checkin_date`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `checkin_profile` ADD CONSTRAINT `checkin_profile_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `daily_checkin` ADD CONSTRAINT `daily_checkin_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
