CREATE TABLE "bot_commands" (
	"id" serial PRIMARY KEY NOT NULL,
	"pattern" text NOT NULL,
	"category" text DEFAULT 'general' NOT NULL,
	"description" text,
	"reply_text" text NOT NULL,
	"buttons" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"footer" text,
	"enabled" boolean DEFAULT true NOT NULL,
	"usage_count" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "bot_downloads" (
	"id" serial PRIMARY KEY NOT NULL,
	"ref" text NOT NULL,
	"game_title" text NOT NULL,
	"game_url" text NOT NULL,
	"image" text,
	"repack_size" text,
	"original_size" text,
	"host" text NOT NULL,
	"magnet" text,
	"part_count" integer DEFAULT 0 NOT NULL,
	"parts" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"status" text DEFAULT 'ready' NOT NULL,
	"requester" text DEFAULT 'panel' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "bot_events" (
	"id" serial PRIMARY KEY NOT NULL,
	"session_key" text DEFAULT 'shadow-x' NOT NULL,
	"level" text DEFAULT 'info' NOT NULL,
	"type" text DEFAULT 'system' NOT NULL,
	"title" text NOT NULL,
	"detail" text,
	"meta" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "bot_friends" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"phone" text NOT NULL,
	"tag" text DEFAULT 'friend' NOT NULL,
	"note" text,
	"auto_reply" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "bot_messages" (
	"id" serial PRIMARY KEY NOT NULL,
	"chat_key" text DEFAULT 'web' NOT NULL,
	"sender_name" text DEFAULT 'user' NOT NULL,
	"body" text NOT NULL,
	"direction" text NOT NULL,
	"buttons" jsonb,
	"image_url" text,
	"source" text DEFAULT 'web' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "bot_sessions" (
	"id" serial PRIMARY KEY NOT NULL,
	"session_key" text NOT NULL,
	"phone" text,
	"owner_name" text,
	"status" text DEFAULT 'disconnected' NOT NULL,
	"pairing_code" text,
	"qr" text,
	"creds" jsonb,
	"last_error" text,
	"connected_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "bot_settings" (
	"id" serial PRIMARY KEY NOT NULL,
	"key" text NOT NULL,
	"value" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "bot_commands_pattern_idx" ON "bot_commands" USING btree ("pattern");--> statement-breakpoint
CREATE UNIQUE INDEX "bot_downloads_ref_idx" ON "bot_downloads" USING btree ("ref");--> statement-breakpoint
CREATE UNIQUE INDEX "bot_friends_phone_idx" ON "bot_friends" USING btree ("phone");--> statement-breakpoint
CREATE UNIQUE INDEX "bot_sessions_key_idx" ON "bot_sessions" USING btree ("session_key");--> statement-breakpoint
CREATE UNIQUE INDEX "bot_settings_key_idx" ON "bot_settings" USING btree ("key");