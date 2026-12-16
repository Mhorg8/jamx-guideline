CREATE TABLE `document_feedback` (
	`document_id` text NOT NULL,
	`response_id` text NOT NULL,
	`helpful` integer NOT NULL,
	FOREIGN KEY (`document_id`) REFERENCES `documents`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `document_feedback_response_uq` ON `document_feedback` (`document_id`,`response_id`);--> statement-breakpoint
ALTER TABLE `documents` ADD `review_owner` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `documents` ADD `review_due_on` text;