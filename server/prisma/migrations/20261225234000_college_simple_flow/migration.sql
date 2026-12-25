-- AlterTable
ALTER TABLE `semesters`
    ADD COLUMN `daily_target_min` INTEGER NOT NULL DEFAULT 60,
    ADD COLUMN `setup_complete` BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE `daily_college_check` (
    `id` VARCHAR(191) NOT NULL,
    `user_id` VARCHAR(191) NOT NULL,
    `check_date` CHAR(10) NOT NULL,
    `studied_done` BOOLEAN NOT NULL DEFAULT false,
    `lectures_done` BOOLEAN NOT NULL DEFAULT false,
    `revision_done` BOOLEAN NOT NULL DEFAULT false,
    `assignment_done` BOOLEAN NOT NULL DEFAULT false,
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `daily_college_check_user_id_check_date_idx`(`user_id`, `check_date`),
    UNIQUE INDEX `daily_college_check_user_id_check_date_key`(`user_id`, `check_date`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `daily_college_check` ADD CONSTRAINT `daily_college_check_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
