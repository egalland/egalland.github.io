CREATE TABLE `answer_counts` (
	`topic` text NOT NULL,
	`answer` text NOT NULL,
	`uses` integer NOT NULL,
	PRIMARY KEY(`topic`, `answer`)
);
