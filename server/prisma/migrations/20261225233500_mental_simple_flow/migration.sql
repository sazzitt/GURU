-- CreateTable
CREATE TABLE `mental_profile` (
    `user_id` VARCHAR(191) NOT NULL,
    `screen_limit_min` INTEGER NOT NULL DEFAULT 150,
    `reading_target_min` INTEGER NOT NULL DEFAULT 20,
    `meditation_target_min` INTEGER NOT NULL DEFAULT 10,
    `speaking_target_min` INTEGER NOT NULL DEFAULT 15,
    `setup_complete` BOOLEAN NOT NULL DEFAULT false,
    `updated_at` DATETIME(3) NOT NULL,

    PRIMARY KEY (`user_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `daily_mental_check` (
    `id` VARCHAR(191) NOT NULL,
    `user_id` VARCHAR(191) NOT NULL,
    `check_date` CHAR(10) NOT NULL,
    `mood_done` BOOLEAN NOT NULL DEFAULT false,
    `meditation_done` BOOLEAN NOT NULL DEFAULT false,
    `reading_done` BOOLEAN NOT NULL DEFAULT false,
    `speaking_done` BOOLEAN NOT NULL DEFAULT false,
    `screen_free_done` BOOLEAN NOT NULL DEFAULT false,
    `screen_limit_kept` BOOLEAN NOT NULL DEFAULT false,
    `reflection_done` BOOLEAN NOT NULL DEFAULT false,
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `daily_mental_check_user_id_check_date_idx`(`user_id`, `check_date`),
    UNIQUE INDEX `daily_mental_check_user_id_check_date_key`(`user_id`, `check_date`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `mental_profile` ADD CONSTRAINT `mental_profile_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `daily_mental_check` ADD CONSTRAINT `daily_mental_check_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
