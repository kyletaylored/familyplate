ALTER TABLE `family_members` ADD `icon` text;--> statement-breakpoint
ALTER TABLE `family_members` ADD `user_id` text REFERENCES users(id);--> statement-breakpoint
ALTER TABLE `meal_ratings` ADD `rated_by_member_id` text REFERENCES family_members(id);--> statement-breakpoint
ALTER TABLE `recipes` ADD `created_by_member_id` text REFERENCES family_members(id);--> statement-breakpoint
ALTER TABLE `users` ADD `email` text;--> statement-breakpoint
CREATE UNIQUE INDEX `users_email_unique` ON `users` (`email`);