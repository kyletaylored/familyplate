PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_calendar_events` (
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
	`assigned_member_id` text,
	`google_event_id` text,
	`google_updated_at` text,
	`deleted_at` text,
	`updated_at` text DEFAULT (datetime('now')),
	`created_at` text DEFAULT (datetime('now')),
	FOREIGN KEY (`created_by_member_id`) REFERENCES `family_members`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`assigned_member_id`) REFERENCES `family_members`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
INSERT INTO `__new_calendar_events`("id", "title", "description", "location", "start_at", "end_at", "all_day", "source_type", "source_id", "created_by_member_id", "assigned_member_id", "google_event_id", "google_updated_at", "deleted_at", "updated_at", "created_at") SELECT "id", "title", "description", "location", "start_at", "end_at", "all_day", "source_type", "source_id", "created_by_member_id", NULL, "google_event_id", "google_updated_at", "deleted_at", "updated_at", "created_at" FROM `calendar_events`;--> statement-breakpoint
DROP TABLE `calendar_events`;--> statement-breakpoint
ALTER TABLE `__new_calendar_events` RENAME TO `calendar_events`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE INDEX `calendar_events_source_idx` ON `calendar_events` (`source_type`,`source_id`);--> statement-breakpoint
CREATE INDEX `calendar_events_start_idx` ON `calendar_events` (`start_at`);--> statement-breakpoint
CREATE UNIQUE INDEX `calendar_events_google_event_idx` ON `calendar_events` (`google_event_id`);
