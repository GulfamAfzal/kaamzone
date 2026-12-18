# Database schema

`User` owns authentication and one role. A user may have one `WorkerProfile` or one `ClientProfile`. Employers own `Job` records. Workers apply through `Application`; the composite unique constraint prevents duplicate applications.

`Payment` is a reserved escrow record associated one-to-one with a job. `Review` links a completed job, reviewer, and target; the database prevents duplicate reviews for the same interaction.

Key indexes cover open-job feeds, location/category filtering, worker application status, and review history. Profile phone numbers, email addresses, CNIC numbers, payment transaction IDs, and relevant relationship tuples are unique.

Sensitive CNIC images are referenced from profile records. They must remain outside public web assets and move to encrypted private object storage with short-lived authorized access before production scale-out.
