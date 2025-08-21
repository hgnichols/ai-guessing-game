-- AlterTable
ALTER TABLE "public"."daily_game_sets" ADD COLUMN     "challengeMaxAttempts" INTEGER NOT NULL DEFAULT 12,
ADD COLUMN     "challengeTargetScore" INTEGER NOT NULL DEFAULT 8,
ADD COLUMN     "classicTotalRounds" INTEGER NOT NULL DEFAULT 10;
