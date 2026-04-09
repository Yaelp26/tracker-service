-- CreateEnum
CREATE TYPE "StudyProfile" AS ENUM ('Visual', 'Auditivo', 'Kinestesico');

-- CreateEnum
CREATE TYPE "AnxietyLevel" AS ENUM ('Bajo', 'Medio', 'Alto');

-- CreateEnum
CREATE TYPE "ResourceType" AS ENUM ('Video', 'Audio', 'Diapositiva', 'Quiz', 'JuegoInteractivo', 'ImagenInteractiva', 'Simulacion', 'DiapositivaAdicional');

-- CreateTable
CREATE TABLE "Student" (
    "id" TEXT NOT NULL,
    "externalId" TEXT,
    "tempSessionToken" TEXT,
    "name" TEXT NOT NULL DEFAULT 'Estudiante',
    "profile" "StudyProfile" NOT NULL DEFAULT 'Visual',
    "anxietyLevel" "AnxietyLevel" NOT NULL DEFAULT 'Bajo',
    "profileScores" JSONB NOT NULL DEFAULT '{}',
    "completedDiagnostic" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Student_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InteractionSession" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "topicId" TEXT NOT NULL,
    "courseId" TEXT NOT NULL,
    "sessionNumber" INTEGER NOT NULL DEFAULT 1,
    "totalTime" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "idleTime" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "tabSwitches" INTEGER NOT NULL DEFAULT 0,
    "missedClicks" INTEGER NOT NULL DEFAULT 0,
    "scrollReversals" INTEGER NOT NULL DEFAULT 0,
    "consecutiveClicks" INTEGER NOT NULL DEFAULT 0,
    "anxietyLevel" "AnxietyLevel",
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "InteractionSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ResourceInteraction" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "resourceType" "ResourceType" NOT NULL,
    "resourceId" TEXT NOT NULL,
    "timeOnResource" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "completed" BOOLEAN NOT NULL DEFAULT false,
    "percentageWatched" DOUBLE PRECISION,
    "timeWatched" DOUBLE PRECISION,
    "timesPaused" INTEGER,
    "timesReplayed" INTEGER,
    "totalSlides" INTEGER,
    "slidesViewed" INTEGER,
    "percentageViewed" DOUBLE PRECISION,
    "timesReviewed" INTEGER,
    "zoomUsed" BOOLEAN,
    "timePerQuestion" JSONB,
    "correctAnswers" INTEGER,
    "incorrectAnswers" INTEGER,
    "attemptsPerQuestion" JSONB,
    "gameCompleted" BOOLEAN,
    "timesPlayed" INTEGER,
    "helpUsed" BOOLEAN,
    "correctResponses" INTEGER,
    "incorrectResponses" INTEGER,
    "completionPercent" DOUBLE PRECISION,
    "zonesMarked" INTEGER,
    "visualAidsUsed" BOOLEAN,
    "attemptsImage" INTEGER,
    "correctIdentifications" INTEGER,
    "dataSelected" JSONB,
    "simulationChanges" INTEGER,
    "attempts" INTEGER,
    "toolsUsed" JSONB,
    "solutionPrecision" DOUBLE PRECISION,
    "modifiedCaseResolved" BOOLEAN,
    "visualSupportUsed" BOOLEAN,
    "reflectionTime" DOUBLE PRECISION,
    "errorsIdentified" INTEGER,
    "reflectionLevel" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ResourceInteraction_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Student_externalId_key" ON "Student"("externalId");

-- CreateIndex
CREATE UNIQUE INDEX "Student_tempSessionToken_key" ON "Student"("tempSessionToken");

-- CreateIndex
CREATE INDEX "InteractionSession_studentId_idx" ON "InteractionSession"("studentId");

-- CreateIndex
CREATE INDEX "InteractionSession_topicId_idx" ON "InteractionSession"("topicId");

-- CreateIndex
CREATE INDEX "InteractionSession_courseId_idx" ON "InteractionSession"("courseId");

-- CreateIndex
CREATE INDEX "ResourceInteraction_sessionId_idx" ON "ResourceInteraction"("sessionId");

-- CreateIndex
CREATE INDEX "ResourceInteraction_resourceType_idx" ON "ResourceInteraction"("resourceType");

-- AddForeignKey
ALTER TABLE "InteractionSession" ADD CONSTRAINT "InteractionSession_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResourceInteraction" ADD CONSTRAINT "ResourceInteraction_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "InteractionSession"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
