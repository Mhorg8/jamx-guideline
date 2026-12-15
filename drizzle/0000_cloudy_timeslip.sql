CREATE TABLE `documentation_routes` (
	`id` text PRIMARY KEY NOT NULL,
	`path` text NOT NULL,
	`display_name` text NOT NULL,
	`description` text DEFAULT '' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `routes_path_uq` ON `documentation_routes` (`path`);--> statement-breakpoint
CREATE INDEX `routes_updated_idx` ON `documentation_routes` (`updated_at`);--> statement-breakpoint
CREATE TABLE `documents` (
	`id` text PRIMARY KEY NOT NULL,
	`route_id` text NOT NULL,
	`document_key` text NOT NULL,
	`title` text NOT NULL,
	`description` text DEFAULT '' NOT NULL,
	`content_json` text NOT NULL,
	`content_html` text NOT NULL,
	`plain_text` text NOT NULL,
	`status` text DEFAULT 'draft' NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`revision` integer DEFAULT 1 NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`published_at` text,
	FOREIGN KEY (`route_id`) REFERENCES `documentation_routes`(`id`) ON UPDATE cascade ON DELETE restrict
);
--> statement-breakpoint
CREATE UNIQUE INDEX `documents_route_key_uq` ON `documents` (`route_id`,`document_key`);--> statement-breakpoint
CREATE INDEX `documents_route_idx` ON `documents` (`route_id`);--> statement-breakpoint
CREATE INDEX `documents_status_idx` ON `documents` (`status`);--> statement-breakpoint
CREATE INDEX `documents_order_idx` ON `documents` (`route_id`,`status`,`sort_order`);--> statement-breakpoint
CREATE INDEX `documents_updated_idx` ON `documents` (`updated_at`);