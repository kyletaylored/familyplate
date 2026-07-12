PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_meal_plan_entries` (
	`id` text PRIMARY KEY NOT NULL,
	`plan_id` text NOT NULL,
	`recipe_id` text,
	`day_of_week` integer NOT NULL,
	`meal_slot` text NOT NULL,
	`entry_kind` text DEFAULT 'recipe' NOT NULL,
	`leftover_source_entry_id` text,
	`freeform_label` text,
	`complexity_override` integer,
	`gcal_event_id` text,
	FOREIGN KEY (`plan_id`) REFERENCES `meal_plans`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`recipe_id`) REFERENCES `recipes`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`leftover_source_entry_id`) REFERENCES `meal_plan_entries`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
INSERT INTO `__new_meal_plan_entries`("id", "plan_id", "recipe_id", "day_of_week", "meal_slot", "entry_kind", "leftover_source_entry_id", "freeform_label", "complexity_override", "gcal_event_id") SELECT "id", "plan_id", "recipe_id", "day_of_week", "meal_slot", 'recipe', NULL, NULL, "complexity_override", "gcal_event_id" FROM `meal_plan_entries`;--> statement-breakpoint
DROP TABLE `meal_plan_entries`;--> statement-breakpoint
ALTER TABLE `__new_meal_plan_entries` RENAME TO `meal_plan_entries`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE INDEX `entries_plan_day_idx` ON `meal_plan_entries` (`plan_id`,`day_of_week`);