-- AlterTable
ALTER TABLE "Usuario" ADD COLUMN     "recuperacion_en" TIMESTAMP(3),
ADD COLUMN     "recuperacion_hash" TEXT,
ADD COLUMN     "sesiones_desde" TIMESTAMP(3);

-- CreateIndex
CREATE UNIQUE INDEX "Usuario_recuperacion_hash_key" ON "Usuario"("recuperacion_hash");

-- La API guarda los emails siempre en minúsculas: los que ya estaban pasan a esa forma.
UPDATE "Usuario" SET "email" = lower("email") WHERE "email" <> lower("email");
