CREATE TABLE `calendar_events` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`description` text,
	`location` text,
	`start_at` text NOT NULL,
	`end_at` text NOT NULL,
	`all_day` integer DEFAULT 0 NOT NULL,
	`source_type` text,
	`source_id` text,
	`created_by_member_id` text,
	`google_event_id` text,
	`google_updated_at` text,
	`deleted_at` text,
	`updated_at` text DEFAULT (datetime('now')),
	`created_at` text DEFAULT (datetime('now')),
	FOREIGN KEY (`created_by_member_id`) REFERENCES `family_members`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `calendar_events_source_idx` ON `calendar_events` (`source_type`,`source_id`);--> statement-breakpoint
CREATE INDEX `calendar_events_start_idx` ON `calendar_events` (`start_at`);--> statement-breakpoint
CREATE UNIQUE INDEX `calendar_events_google_event_idx` ON `calendar_events` (`google_event_id`);--> statement-breakpoint
CREATE TABLE `calendar_sync_conflicts` (
	`id` text PRIMARY KEY NOT NULL,
	`calendar_event_id` text NOT NULL,
	`resolved_at` text DEFAULT (datetime('now')),
	`kept_side` text NOT NULL,
	`discarded_snapshot` text NOT NULL,
	FOREIGN KEY (`calendar_event_id`) REFERENCES `calendar_events`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `google_calendar_sync_state` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_user_id` text NOT NULL,
	`google_calendar_id` text NOT NULL,
	`sync_token` text,
	`last_polled_at` text,
	`last_full_sync_at` text,
	`created_at` text DEFAULT (datetime('now')),
	FOREIGN KEY (`owner_user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `gcal_sync_state_unique` ON `google_calendar_sync_state` (`owner_user_id`,`google_calendar_id`);--> statement-breakpoint
CREATE TABLE `tasks` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`description` text,
	`due_at` text,
	`assigned_member_id` text,
	`completed_at` text,
	`created_by_member_id` text,
	`created_at` text DEFAULT (datetime('now')),
	FOREIGN KEY (`assigned_member_id`) REFERENCES `family_members`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`created_by_member_id`) REFERENCES `family_members`(`id`) ON UPDATE no action ON DELETE set null
);
