-- Audit fixes (BE-08, BE-09, BE-14, MF-02, MF-08, MF-16)

-- BE-14: a role must always be chosen explicitly
ALTER TABLE `User` ALTER COLUMN `role` DROP DEFAULT;

-- BE-09 / MF-08: keep existing CNIC references, rename to an honest name
ALTER TABLE `WorkerProfile` RENAME COLUMN `cnicEncrypted` TO `cnicImages`;
ALTER TABLE `ClientProfile` RENAME COLUMN `cnicPhoto` TO `cnicImages`;

-- MF-02: reason shown to the user when an admin rejects verification
ALTER TABLE `WorkerProfile` ADD COLUMN `rejectionReason` TEXT NULL;
ALTER TABLE `ClientProfile` ADD COLUMN `rejectionReason` TEXT NULL;

-- BE-08: shift details as real columns
ALTER TABLE `Job` ADD COLUMN `workHours` INTEGER NULL,
    ADD COLUMN `startDate` DATE NULL,
    ADD COLUMN `startTime` VARCHAR(5) NULL,
    ADD COLUMN `totalDays` INTEGER NULL,
    ADD COLUMN `salaryPerDay` DECIMAL(65, 30) NULL;

-- BE-14 / MF-16: application status becomes an enum (adds WITHDRAWN)
UPDATE `Application` SET `status` = 'PENDING'
  WHERE `status` NOT IN ('PENDING', 'REVIEWING', 'SHORTLISTED', 'INTERVIEW', 'ACCEPTED', 'REJECTED', 'WITHDRAWN');
ALTER TABLE `Application` MODIFY `status` ENUM('PENDING', 'REVIEWING', 'SHORTLISTED', 'INTERVIEW', 'ACCEPTED', 'REJECTED', 'WITHDRAWN') NOT NULL DEFAULT 'PENDING';
