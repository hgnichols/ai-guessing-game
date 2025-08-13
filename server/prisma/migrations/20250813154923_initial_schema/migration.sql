-- CreateTable
CREATE TABLE "public"."text_entries" (
    "id" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "isAI" BOOLEAN NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "text_entries_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "text_entries_isAI_idx" ON "public"."text_entries"("isAI");

-- CreateIndex
CREATE INDEX "text_entries_createdAt_idx" ON "public"."text_entries"("createdAt");
