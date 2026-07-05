CREATE TABLE `family_members` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`is_kid` integer DEFAULT 0,
	`avatar_color` text DEFAULT '#6366f1',
	`created_at` text DEFAULT (datetime('now'))
);
--> statement-breakpoint
CREATE TABLE `ingredient_catalog` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`name_normalized` text NOT NULL,
	`category` text NOT NULL,
	`is_builtin` integer DEFAULT 0,
	`created_at` text DEFAULT (datetime('now'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `ingredient_catalog_name_normalized_unique` ON `ingredient_catalog` (`name_normalized`);--> statement-breakpoint
CREATE INDEX `catalog_normalized_idx` ON `ingredient_catalog` (`name_normalized`);--> statement-breakpoint
CREATE TABLE `ingredients` (
	`id` text PRIMARY KEY NOT NULL,
	`recipe_id` text NOT NULL,
	`catalog_id` text NOT NULL,
	`component_id` text,
	`quantity` text,
	`optional` integer DEFAULT 0,
	FOREIGN KEY (`recipe_id`) REFERENCES `recipes`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`catalog_id`) REFERENCES `ingredient_catalog`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`component_id`) REFERENCES `recipe_components`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE TABLE `kids_picks` (
	`id` text PRIMARY KEY NOT NULL,
	`recipe_id` text NOT NULL,
	`member_id` text NOT NULL,
	`week_start` text NOT NULL,
	`created_at` text DEFAULT (datetime('now')),
	FOREIGN KEY (`recipe_id`) REFERENCES `recipes`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`member_id`) REFERENCES `family_members`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `picks_week_idx` ON `kids_picks` (`week_start`,`member_id`);--> statement-breakpoint
CREATE TABLE `meal_plan_entries` (
	`id` text PRIMARY KEY NOT NULL,
	`plan_id` text NOT NULL,
	`recipe_id` text NOT NULL,
	`day_of_week` integer NOT NULL,
	`meal_slot` text NOT NULL,
	`complexity_override` integer,
	`gcal_event_id` text,
	FOREIGN KEY (`plan_id`) REFERENCES `meal_plans`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`recipe_id`) REFERENCES `recipes`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `entries_plan_day_idx` ON `meal_plan_entries` (`plan_id`,`day_of_week`);--> statement-breakpoint
CREATE TABLE `meal_plans` (
	`id` text PRIMARY KEY NOT NULL,
	`week_start` text NOT NULL,
	`created_by` text,
	`notes` text,
	`created_at` text DEFAULT (datetime('now')),
	FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE TABLE `meal_ratings` (
	`id` text PRIMARY KEY NOT NULL,
	`recipe_id` text NOT NULL,
	`rating` integer NOT NULL,
	`rated_by` text NOT NULL,
	`notes` text,
	`cooked_on` text,
	`created_at` text DEFAULT (datetime('now')),
	FOREIGN KEY (`recipe_id`) REFERENCES `recipes`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `ratings_recipe_idx` ON `meal_ratings` (`recipe_id`);--> statement-breakpoint
CREATE TABLE `member_avoidances` (
	`id` text PRIMARY KEY NOT NULL,
	`member_id` text NOT NULL,
	`avoidance_value` text NOT NULL,
	`reason` text,
	`severity` text DEFAULT 'avoid' NOT NULL,
	`created_at` text DEFAULT (datetime('now')),
	FOREIGN KEY (`member_id`) REFERENCES `family_members`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `recipe_components` (
	`id` text PRIMARY KEY NOT NULL,
	`recipe_id` text NOT NULL,
	`role` text NOT NULL,
	`label` text NOT NULL,
	`swappable` integer DEFAULT 0,
	`sort_order` integer DEFAULT 0,
	FOREIGN KEY (`recipe_id`) REFERENCES `recipes`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `recipes` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`description` text,
	`instructions` text,
	`servings` integer DEFAULT 4,
	`prep_minutes` integer,
	`cook_minutes` integer,
	`complexity` integer,
	`kid_friendly` integer DEFAULT 1,
	`cuisine` text,
	`food_groups` text,
	`tags` text,
	`source` text DEFAULT 'user',
	`created_at` text DEFAULT (datetime('now')),
	`updated_at` text DEFAULT (datetime('now'))
);
--> statement-breakpoint
CREATE INDEX `recipes_name_idx` ON `recipes` (`name`);--> statement-breakpoint
CREATE TABLE `refresh_tokens` (
	`token` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`expires_at` text NOT NULL,
	`created_at` text DEFAULT (datetime('now')),
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `settings` (
	`key` text PRIMARY KEY NOT NULL,
	`value` text
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`username` text NOT NULL,
	`password_hash` text NOT NULL,
	`role` text DEFAULT 'admin' NOT NULL,
	`google_refresh_token` text,
	`created_at` text DEFAULT (datetime('now'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `users_username_unique` ON `users` (`username`);