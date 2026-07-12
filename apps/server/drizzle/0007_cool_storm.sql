CREATE TABLE `list_items` (
	`id` text PRIMARY KEY NOT NULL,
	`list_id` text NOT NULL,
	`label` text NOT NULL,
	`checked` integer DEFAULT 0 NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`added_by_member_id` text,
	`created_at` text DEFAULT (datetime('now')),
	FOREIGN KEY (`list_id`) REFERENCES `lists`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`added_by_member_id`) REFERENCES `family_members`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `list_items_list_idx` ON `list_items` (`list_id`);--> statement-breakpoint
CREATE TABLE `lists` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`icon` text,
	`active` integer DEFAULT 1 NOT NULL,
	`created_by_member_id` text,
	`created_at` text DEFAULT (datetime('now')),
	FOREIGN KEY (`created_by_member_id`) REFERENCES `family_members`(`id`) ON UPDATE no action ON DELETE set null
);
