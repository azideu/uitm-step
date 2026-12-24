CREATE TYPE "public"."notification_type" AS ENUM('order_created', 'order_paid', 'order_delivered', 'order_completed', 'order_cancelled', 'order_status_admin', 'review_received', 'report_submitted', 'report_resolved', 'appeal_submitted', 'appeal_resolved', 'feedback_submitted');--> statement-breakpoint
CREATE TABLE "notifications" (
	"notification_id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"type" "notification_type" NOT NULL,
	"title" varchar(140) NOT NULL,
	"body" text NOT NULL,
	"href" varchar(255) NOT NULL,
	"is_read" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_users_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_notifications_user_read_created" ON "notifications" USING btree ("user_id","is_read","created_at");