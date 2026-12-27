# DEF-307 · README setup uses PowerShell `Copy-Item`, which does not exist on Linux

- id: DEF-307
- severity: S3
- priority: P3
- status: Reported
- module: NFR
- found-by: SR-314
- build: cf034ab
- github: –
- reviewed-by: Muhammad Gulfam Afzal, 2026-12-27

## Steps to reproduce
1. On Linux (bash), follow README.md "Local setup" line by line.

## Expected result
NFR-14: "Portability: The system shall install and run on Linux with Node.js 20+ by following the README steps."

## Actual result
Code review of the README: the setup block is fenced as `powershell` (README.md:33) and step 2 is `Copy-Item .env.example .env` (README.md:35). `Copy-Item` is a PowerShell cmdlet with no bash equivalent of that name; by reading (not executed), bash reports "command not found", so `.env` is not created and the next step (`npx prisma migrate deploy`) has no DATABASE_URL. The other blocks (README.md:43, 56, 68) are also marked `powershell`, though their commands work in bash.

## Evidence
README.md:33-39.

## Hypothesis (unconfirmed)
The README was written on Windows; `cp .env.example .env` is the Linux equivalent (workaround).

## History
| Date | Status | By | Note |
|---|---|---|---|
| 2026-12-27 | New | Ahmad Hassan | Found by static review SR-314 (environment observation) |
| 2026-12-27 | Reported | Muhammad Gulfam Afzal | Confirmed by reading README.md:33-35. S3 kept (workaround: cp). Actual reworded as by-reading. Separate root cause from DEF-306. |
