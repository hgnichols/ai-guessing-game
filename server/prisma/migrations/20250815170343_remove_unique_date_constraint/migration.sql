-- DropIndex
DROP INDEX "public"."daily_game_sets_date_key";

-- AlterTable
ALTER TABLE "public"."daily_game_sets" ALTER COLUMN "date" SET DATA TYPE TIMESTAMP(3);
