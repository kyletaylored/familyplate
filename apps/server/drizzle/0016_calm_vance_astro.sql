PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_ui_preferences` (
	`member_id` text PRIMARY KEY NOT NULL,
	`nav_orientation` text DEFAULT 'auto' NOT NULL,
	FOREIGN KEY (`member_id`) REFERENCES `family_members`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
INSERT INTO `__new_ui_preferences`("member_id", "nav_orientation") SELECT "member_id", "nav_orientation" FROM `ui_preferences`;--> statement-breakpoint
DROP TABLE `ui_preferences`;--> statement-breakpoint
ALTER TABLE `__new_ui_preferences` RENAME TO `ui_preferences`;--> statement-breakpoint
PRAGMA foreign_keys=ON;