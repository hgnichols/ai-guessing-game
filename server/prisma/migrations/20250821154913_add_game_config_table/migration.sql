/*
  Warnings:

  - You are about to drop the column `classicTotalRounds` on the `daily_game_sets` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "public"."daily_game_sets" DROP COLUMN "classicTotalRounds";

-- CreateTable
CREATE TABLE "public"."game_config" (
    "id" TEXT NOT NULL,
    "contentPairCount" INTEGER NOT NULL DEFAULT 12,
    "challengeTargetScore" INTEGER NOT NULL DEFAULT 8,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "game_config_pkey" PRIMARY KEY ("id")
);
