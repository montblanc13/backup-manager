CREATE TABLE `encryption_keys` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`label` text NOT NULL,
	`armored_key` text NOT NULL,
	`fingerprint` text NOT NULL UNIQUE,
	`user_id` text,
	`created_at` text NOT NULL
);
--> statement-breakpoint
ALTER TABLE `tasks` ADD `encrypted` integer DEFAULT false NOT NULL;