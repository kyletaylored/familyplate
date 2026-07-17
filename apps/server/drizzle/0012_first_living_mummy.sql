CREATE TABLE `calendar_view_preferences` (
	`id` text PRIMARY KEY NOT NULL,
	`member_id` text NOT NULL,
	`default_view` text DEFAULT 'week' NOT NULL,
	`filter_events` integer DEFAULT 1 NOT NULL,
	`filter_meals` integer DEFAULT 1 NOT NULL,
	`filter_tasks` integer DEFAULT 1 NOT NULL,
	`filter_chores` integer DEFAULT 0 NOT NULL,
	`updated_at` text DEFAULT (datetime('now')),
	FOREIGN KEY (`member_id`) REFERENCES `family_members`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `calendar_view_preferences_member_unique` ON `calendar_view_preferences` (`member_id`);