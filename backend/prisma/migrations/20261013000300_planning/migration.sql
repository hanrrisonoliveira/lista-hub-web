-- CreateTable
CREATE TABLE "Category" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "name" VARCHAR(80) NOT NULL,
    "key" VARCHAR(80) NOT NULL,

    CONSTRAINT "Category_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Brand" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "name" VARCHAR(80) NOT NULL,
    "key" VARCHAR(80) NOT NULL,

    CONSTRAINT "Brand_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MonthlyTemplate" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "name" VARCHAR(80) NOT NULL,

    CONSTRAINT "MonthlyTemplate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MonthlyTemplateItem" (
    "id" UUID NOT NULL,
    "templateId" UUID NOT NULL,
    "name" VARCHAR(80) NOT NULL,
    "category" VARCHAR(80) NOT NULL DEFAULT 'Sem categoria',
    "brand" VARCHAR(80),
    "alternativeBrand" VARCHAR(80),
    "quantity" INTEGER NOT NULL,
    "price" DECIMAL(12,2) NOT NULL,
    "position" INTEGER NOT NULL,

    CONSTRAINT "MonthlyTemplateItem_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Category_userId_key_key" ON "Category"("userId", "key");

-- CreateIndex
CREATE UNIQUE INDEX "Brand_userId_key_key" ON "Brand"("userId", "key");

-- CreateIndex
CREATE UNIQUE INDEX "MonthlyTemplate_userId_key" ON "MonthlyTemplate"("userId");

-- CreateIndex
CREATE INDEX "MonthlyTemplateItem_templateId_position_idx" ON "MonthlyTemplateItem"("templateId", "position");

-- AddForeignKey
ALTER TABLE "Category" ADD CONSTRAINT "Category_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Brand" ADD CONSTRAINT "Brand_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MonthlyTemplate" ADD CONSTRAINT "MonthlyTemplate_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MonthlyTemplateItem" ADD CONSTRAINT "MonthlyTemplateItem_templateId_fkey" FOREIGN KEY ("templateId") REFERENCES "MonthlyTemplate"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Initialize existing accounts and preserve labels already stored in lists.
INSERT INTO "Category" ("id", "userId", "name", "key")
SELECT gen_random_uuid(), u.id, c.name, lower(c.name)
FROM "User" u CROSS JOIN (VALUES ('Sem categoria'), ('Hortifruti'), ('Carnes e peixes'),
('Laticínios'), ('Padaria'), ('Mercearia'), ('Bebidas'), ('Congelados'), ('Limpeza'),
('Higiene pessoal'), ('Pets'), ('Outros')) AS c(name)
ON CONFLICT ("userId", "key") DO NOTHING;

INSERT INTO "Category" ("id", "userId", "name", "key")
SELECT gen_random_uuid(), labels."userId", labels.name, lower(labels.name)
FROM (SELECT DISTINCT ON (l."userId", lower(i.category)) l."userId", i.category AS name
FROM "ShoppingItem" i JOIN "ShoppingList" l ON l.id = i."listId"
ORDER BY l."userId", lower(i.category), i.category) labels
ON CONFLICT ("userId", "key") DO NOTHING;

INSERT INTO "Brand" ("id", "userId", "name", "key")
SELECT gen_random_uuid(), labels."userId", labels.name, lower(labels.name)
FROM (SELECT DISTINCT ON (l."userId", lower(b.name)) l."userId", b.name
FROM "ShoppingItem" i JOIN "ShoppingList" l ON l.id = i."listId"
CROSS JOIN LATERAL (VALUES (i.brand), (i."alternativeBrand")) b(name)
WHERE b.name IS NOT NULL
ORDER BY l."userId", lower(b.name), b.name) labels
ON CONFLICT ("userId", "key") DO NOTHING;
