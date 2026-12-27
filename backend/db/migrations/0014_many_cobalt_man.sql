CREATE TABLE "stats_starts" (
	"hour" timestamp with time zone NOT NULL,
	"source" text NOT NULL,
	"count" integer NOT NULL,
	CONSTRAINT "stats_starts_hour_source_pk" PRIMARY KEY("hour","source")
);
