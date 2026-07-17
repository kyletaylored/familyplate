CREATE TABLE `ui_preferences` (
	`member_id` text PRIMARY KEY NOT NULL,
	`nav_orientation` text DEFAULT 'vertical' NOT NULL,
	FOREIGN KEY (`member_id`) REFERENCES `family_members`(`id`) ON UPDATE no action ON DELETE cascade
);
