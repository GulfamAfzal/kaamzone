-- Runs once when the volume is created. The app user may create per-tester databases
-- (kaamzone_<name>) and Prisma shadow databases.
GRANT ALL PRIVILEGES ON *.* TO 'kaamzone'@'%';
FLUSH PRIVILEGES;
