-- AlterTable
ALTER TABLE "public"."text_entries" ADD COLUMN     "basedOnTextId" TEXT;

-- CreateIndex
CREATE INDEX "text_entries_basedOnTextId_idx" ON "public"."text_entries"("basedOnTextId");

-- AddForeignKey
ALTER TABLE "public"."text_entries" ADD CONSTRAINT "text_entries_basedOnTextId_fkey" FOREIGN KEY ("basedOnTextId") REFERENCES "public"."text_entries"("id") ON DELETE SET NULL ON UPDATE CASCADE;
