PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_chores` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`icon` text,
	`points_value` integer,
	`currency_value_cents` integer,
	`active` integer DEFAULT 1 NOT NULL,
	`created_by_member_id` text,
	`created_at` text DEFAULT (datetime('now')),
	FOREIGN KEY (`created_by_member_id`) REFERENCES `family_members`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT `chores_reward_value_check` CHECK (`points_value` IS NOT NULL OR `currency_value_cents` IS NOT NULL)
);
--> statement-breakpoint
INSERT INTO `__new_chores`("id", "name", "icon", "points_value", "currency_value_cents", "active", "created_by_member_id", "created_at") SELECT "id", "name", "icon", "points_value", "currency_value_cents", "active", "created_by_member_id", "created_at" FROM `chores`;--> statement-breakpoint
DROP TABLE `chores`;--> statement-breakpoint
ALTER TABLE `__new_chores` RENAME TO `chores`;--> statement-breakpoint
PRAGMA foreign_keys=ON;
