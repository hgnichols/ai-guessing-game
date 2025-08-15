-- CreateTable
CREATE TABLE "public"."daily_game_sets" (
    "id" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "daily_game_sets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."daily_game_set_entries" (
    "id" TEXT NOT NULL,
    "dailyGameSetId" TEXT NOT NULL,
    "textEntryId" TEXT NOT NULL,
    "orderIndex" INTEGER NOT NULL,

    CONSTRAINT "daily_game_set_entries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."user_game_results" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "dailyGameSetId" TEXT NOT NULL,
    "score" INTEGER NOT NULL,
    "totalRounds" INTEGER NOT NULL,
    "accuracy" DOUBLE PRECISION NOT NULL,
    "selections" JSONB NOT NULL,
    "completedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_game_results_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "daily_game_sets_date_key" ON "public"."daily_game_sets"("date");

-- CreateIndex
CREATE INDEX "daily_game_sets_date_idx" ON "public"."daily_game_sets"("date");

-- CreateIndex
CREATE UNIQUE INDEX "daily_game_set_entries_dailyGameSetId_textEntryId_key" ON "public"."daily_game_set_entries"("dailyGameSetId", "textEntryId");

-- CreateIndex
CREATE UNIQUE INDEX "daily_game_set_entries_dailyGameSetId_orderIndex_key" ON "public"."daily_game_set_entries"("dailyGameSetId", "orderIndex");

-- CreateIndex
CREATE INDEX "user_game_results_sessionId_idx" ON "public"."user_game_results"("sessionId");

-- CreateIndex
CREATE INDEX "user_game_results_dailyGameSetId_idx" ON "public"."user_game_results"("dailyGameSetId");

-- CreateIndex
CREATE UNIQUE INDEX "user_game_results_sessionId_dailyGameSetId_key" ON "public"."user_game_results"("sessionId", "dailyGameSetId");

-- AddForeignKey
ALTER TABLE "public"."daily_game_set_entries" ADD CONSTRAINT "daily_game_set_entries_dailyGameSetId_fkey" FOREIGN KEY ("dailyGameSetId") REFERENCES "public"."daily_game_sets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."daily_game_set_entries" ADD CONSTRAINT "daily_game_set_entries_textEntryId_fkey" FOREIGN KEY ("textEntryId") REFERENCES "public"."text_entries"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."user_game_results" ADD CONSTRAINT "user_game_results_dailyGameSetId_fkey" FOREIGN KEY ("dailyGameSetId") REFERENCES "public"."daily_game_sets"("id") ON DELETE CASCADE ON UPDATE CASCADE;
