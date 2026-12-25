-- CreateTable
CREATE TABLE `physical_profile` (
    `user_id` VARCHAR(191) NOT NULL,
    `height_cm` DOUBLE NOT NULL,
    `weight_kg` DOUBLE NOT NULL,
    `protein_target_g` INTEGER NOT NULL DEFAULT 120,
    `water_target_l` DOUBLE NOT NULL DEFAULT 3,
    `setup_complete` BOOLEAN NOT NULL DEFAULT false,
    `updated_at` DATETIME(3) NOT NULL,

    PRIMARY KEY (`user_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `daily_check` (
    `id` VARCHAR(191) NOT NULL,
    `user_id` VARCHAR(191) NOT NULL,
    `check_date` CHAR(10) NOT NULL,
    `workout_done` BOOLEAN NOT NULL DEFAULT false,
    `protein_done` BOOLEAN NOT NULL DEFAULT false,
    `water_done` BOOLEAN NOT NULL DEFAULT false,
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `daily_check_user_id_check_date_idx`(`user_id`, `check_date`),
    UNIQUE INDEX `daily_check_user_id_check_date_key`(`user_id`, `check_date`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `physical_profile` ADD CONSTRAINT `physical_profile_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `daily_check` ADD CONSTRAINT `daily_check_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
