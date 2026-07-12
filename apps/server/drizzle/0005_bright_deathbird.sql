CREATE TABLE `bank_transactions` (
	`id` text PRIMARY KEY NOT NULL,
	`member_id` text,
	`currency` text NOT NULL,
	`amount` integer NOT NULL,
	`transaction_type` text NOT NULL,
	`reward_id` text,
	`note` text,
	`recorded_by_member_id` text,
	`created_at` text DEFAULT (datetime('now')),
	FOREIGN KEY (`member_id`) REFERENCES `family_members`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`reward_id`) REFERENCES `rewards`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`recorded_by_member_id`) REFERENCES `family_members`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE TABLE `chore_assignments` (
	`id` text PRIMARY KEY NOT NULL,
	`chore_id` text NOT NULL,
	`member_id` text NOT NULL,
	`recurrence` text DEFAULT 'once' NOT NULL,
	`recurrence_days` text,
	`active` integer DEFAULT 1 NOT NULL,
	`created_at` text DEFAULT (datetime('now')),
	FOREIGN KEY (`chore_id`) REFERENCES `chores`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`member_id`) REFERENCES `family_members`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `chore_assignments_unique` ON `chore_assignments` (`chore_id`,`member_id`);--> statement-breakpoint
CREATE TABLE `chore_completions` (
	`id` text PRIMARY KEY NOT NULL,
	`chore_id` text NOT NULL,
	`completed_by_member_id` text,
	`completed_on` text NOT NULL,
	`reward_type` text NOT NULL,
	`reward_amount` integer NOT NULL,
	`created_at` text DEFAULT (datetime('now')),
	FOREIGN KEY (`chore_id`) REFERENCES `chores`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`completed_by_member_id`) REFERENCES `family_members`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `completions_chore_day_idx` ON `chore_completions` (`chore_id`,`completed_on`);--> statement-breakpoint
CREATE INDEX `completions_member_idx` ON `chore_completions` (`completed_by_member_id`);--> statement-breakpoint
CREATE TABLE `chores` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`icon` text,
	`points_value` integer,
	`currency_value_cents` integer,
	`active` integer DEFAULT 1 NOT NULL,
	`created_by_member_id` text,
	`created_at` text DEFAULT (datetime('now')),
	FOREIGN KEY (`created_by_member_id`) REFERENCES `family_members`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE TABLE `rewards` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`description` text,
	`cost_type` text NOT NULL,
	`cost` integer NOT NULL,
	`icon` text,
	`active` integer DEFAULT 1 NOT NULL,
	`created_by_member_id` text,
	`created_at` text DEFAULT (datetime('now')),
	FOREIGN KEY (`created_by_member_id`) REFERENCES `family_members`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
ALTER TABLE `family_members` ADD `reward_preference` text;