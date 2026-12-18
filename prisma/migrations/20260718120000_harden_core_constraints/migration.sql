ALTER TABLE `User` ADD COLUMN `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3);
ALTER TABLE `ClientProfile` ADD CONSTRAINT `ClientProfile_phoneNumber_key` UNIQUE (`phoneNumber`);
ALTER TABLE `WorkerProfile` ADD CONSTRAINT `WorkerProfile_phoneNumber_key` UNIQUE (`phoneNumber`);
CREATE UNIQUE INDEX `Application_jobId_workerId_key` ON `Application`(`jobId`, `workerId`);
CREATE INDEX `Application_workerId_status_idx` ON `Application`(`workerId`, `status`);
CREATE INDEX `Job_status_createdAt_idx` ON `Job`(`status`, `createdAt`);
CREATE INDEX `Job_province_district_category_idx` ON `Job`(`province`, `district`, `category`);
CREATE UNIQUE INDEX `Review_jobId_reviewerId_targetId_key` ON `Review`(`jobId`, `reviewerId`, `targetId`);
CREATE INDEX `Review_targetId_createdAt_idx` ON `Review`(`targetId`, `createdAt`);
