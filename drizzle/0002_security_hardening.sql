ALTER TABLE "users" ALTER COLUMN "otp_code" SET DATA TYPE varchar(64);--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "unit_price" numeric(10, 2);--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "otp_expires_at" timestamp with time zone;