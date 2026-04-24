-- CreateTable
CREATE TABLE "AgriProduct" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "imageUrl" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "marketPrice" TEXT NOT NULL,
    "quantityText" TEXT NOT NULL,
    "annualProduction" TEXT NOT NULL,
    "annualTrade" TEXT NOT NULL,
    "annualProductionUnit" TEXT NOT NULL DEFAULT '',
    "annualTradeUnit" TEXT NOT NULL DEFAULT '',
    "featured" BOOLEAN NOT NULL DEFAULT false,
    "ownerId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AgriProduct_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "AgriProductReview" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "rating" INTEGER NOT NULL,
    "comment" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AgriProductReview_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "AgriProductReview_productId_fkey" FOREIGN KEY ("productId") REFERENCES "AgriProduct" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "AgriProduct_featured_idx" ON "AgriProduct"("featured");

-- CreateIndex
CREATE INDEX "AgriProduct_category_idx" ON "AgriProduct"("category");

-- CreateIndex
CREATE INDEX "AgriProduct_ownerId_idx" ON "AgriProduct"("ownerId");

-- CreateIndex
CREATE INDEX "AgriProductReview_productId_idx" ON "AgriProductReview"("productId");

-- CreateIndex
CREATE INDEX "AgriProductReview_userId_idx" ON "AgriProductReview"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "AgriProductReview_userId_productId_key" ON "AgriProductReview"("userId", "productId");
