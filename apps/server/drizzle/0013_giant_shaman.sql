CREATE TABLE `dashboard_layout_widgets` (
	`id` text PRIMARY KEY NOT NULL,
	`layout_id` text NOT NULL,
	`widget_definition_id` text NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`grid_x` integer,
	`grid_y` integer,
	`width_cols` integer,
	`height_rows` integer,
	`config_json` text,
	FOREIGN KEY (`layout_id`) REFERENCES `dashboard_layouts`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`widget_definition_id`) REFERENCES `dashboard_widget_definitions`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `dashboard_layouts` (
	`id` text PRIMARY KEY NOT NULL,
	`member_id` text NOT NULL,
	`name` text DEFAULT 'default' NOT NULL,
	`is_active` integer DEFAULT 1 NOT NULL,
	`created_at` text DEFAULT (datetime('now')),
	`updated_at` text DEFAULT (datetime('now')),
	FOREIGN KEY (`member_id`) REFERENCES `family_members`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `dashboard_layouts_member_name_unique` ON `dashboard_layouts` (`member_id`,`name`);--> statement-breakpoint
CREATE TABLE `dashboard_widget_definitions` (
	`id` text PRIMARY KEY NOT NULL,
	`label` text NOT NULL,
	`default_width_cols` integer DEFAULT 1 NOT NULL,
	`default_height_rows` integer DEFAULT 1 NOT NULL,
	`config_schema_version` integer DEFAULT 1 NOT NULL
);
