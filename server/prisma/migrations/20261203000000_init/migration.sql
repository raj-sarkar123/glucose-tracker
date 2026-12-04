CREATE TABLE "users" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" VARCHAR(100) NOT NULL,
    "email" VARCHAR(255) NOT NULL,
    "password_hash" VARCHAR(255) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "readings" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "reading_date" DATE NOT NULL,
    "slot" VARCHAR(30) NOT NULL,
    "value" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "readings_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "readings_value_check" CHECK ("value" >= 40 AND "value" <= 600),
    CONSTRAINT "readings_slot_check" CHECK ("slot" IN ('morning', 'after_breakfast', 'after_lunch', 'after_dinner'))
);

CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

CREATE INDEX "readings_user_id_reading_date_idx" ON "readings"("user_id", "reading_date");

CREATE UNIQUE INDEX "readings_user_id_reading_date_slot_key" ON "readings"("user_id", "reading_date", "slot");

ALTER TABLE "readings" ADD CONSTRAINT "readings_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
        REVOKE ALL ON TABLE "users" FROM anon;
        REVOKE ALL ON TABLE "readings" FROM anon;
    END IF;
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
        REVOKE ALL ON TABLE "users" FROM authenticated;
        REVOKE ALL ON TABLE "readings" FROM authenticated;
    END IF;
END $$;
