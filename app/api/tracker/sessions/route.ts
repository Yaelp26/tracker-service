import { NextRequest, NextResponse } from 'next/server'
import { ZodError } from 'zod'
import { prisma } from '@/lib/prisma'
import { InteractionSessionSchema } from '@/lib/schemas/session.schema'
import type { CreateSessionResponse, ApiError } from '@/types/tracker.types'
import type { ResourceInteractionInput } from '@/lib/schemas/resource.schema'
import type { Prisma } from '@prisma/client'

export async function POST(
  request: NextRequest
): Promise<NextResponse<CreateSessionResponse | ApiError>> {
  let body: unknown

  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  let parsed: ReturnType<typeof InteractionSessionSchema.parse>

  try {
    parsed = InteractionSessionSchema.parse(body)
  } catch (err) {
    if (err instanceof ZodError) {
      return NextResponse.json(
        { error: 'Validation failed', details: err.flatten() },
        { status: 422 }
      )
    }
    throw err
  }

  const {
    tempSessionToken,
    topicId,
    courseId,
    profile,
    totalTime,
    idleTime,
    tabSwitches,
    missedClicks,
    scrollReversals,
    consecutiveClicks,
    resources,
  } = parsed

  // Buscar o crear Student por tempSessionToken
  const student = await prisma.student.upsert({
    where: { tempSessionToken },
    update: { profile },
    create: { tempSessionToken, profile },
  })

  // Calcular sessionNumber
  const previousSessions = await prisma.interactionSession.count({
    where: { studentId: student.id, topicId },
  })
  const sessionNumber = previousSessions + 1

  // Crear sesión con sus recursos en una transacción
  const session = await prisma.$transaction(async (tx) => {
    const newSession = await tx.interactionSession.create({
      data: {
        studentId: student.id,
        topicId,
        courseId,
        sessionNumber,
        totalTime,
        idleTime,
        tabSwitches,
        missedClicks,
        scrollReversals,
        consecutiveClicks,
      },
    })

    if (resources.length > 0) {
      await tx.resourceInteraction.createMany({
        data: resources.map((r: ResourceInteractionInput) =>
          buildResourceData(newSession.id, r)
        ),
      })
    }

    return newSession
  })

  return NextResponse.json(
    {
      sessionId: session.id,
      studentId: student.id,
      sessionNumber,
    },
    { status: 201 }
  )
}

function buildResourceData(
  sessionId: string,
  r: ResourceInteractionInput
): Prisma.ResourceInteractionCreateManyInput {
  return {
    sessionId,
    resourceType: r.resourceType,
    resourceId: r.resourceId,
    timeOnResource: r.timeOnResource,
    completed: r.completed,

    // Video / Audio
    percentageWatched: r.percentageWatched,
    timeWatched: r.timeWatched,
    timesPaused: r.timesPaused,
    timesReplayed: r.timesReplayed,

    // Diapositiva
    totalSlides: r.totalSlides,
    slidesViewed: r.slidesViewed,
    percentageViewed: r.percentageViewed,
    timesReviewed: r.timesReviewed,
    zoomUsed: r.zoomUsed,

    // Quiz
    timePerQuestion: r.timePerQuestion
      ? (r.timePerQuestion as Prisma.InputJsonValue)
      : undefined,
    correctAnswers: r.correctAnswers,
    incorrectAnswers: r.incorrectAnswers,
    attemptsPerQuestion: r.attemptsPerQuestion
      ? (r.attemptsPerQuestion as Prisma.InputJsonValue)
      : undefined,

    // Juego interactivo
    gameCompleted: r.gameCompleted,
    timesPlayed: r.timesPlayed,
    helpUsed: r.helpUsed,
    correctResponses: r.correctResponses,
    incorrectResponses: r.incorrectResponses,
    completionPercent: r.completionPercent,

    // Imagen interactiva
    zonesMarked: r.zonesMarked,
    visualAidsUsed: r.visualAidsUsed,
    attemptsImage: r.attemptsImage,
    correctIdentifications: r.correctIdentifications,

    // Simulación
    dataSelected: r.dataSelected
      ? (r.dataSelected as Prisma.InputJsonValue)
      : undefined,
    simulationChanges: r.simulationChanges,
    attempts: r.attempts,
    toolsUsed: r.toolsUsed
      ? (r.toolsUsed as Prisma.InputJsonValue)
      : undefined,
    solutionPrecision: r.solutionPrecision,

    // Diapositiva adicional
    modifiedCaseResolved: r.modifiedCaseResolved,
    visualSupportUsed: r.visualSupportUsed,
    reflectionTime: r.reflectionTime,
    errorsIdentified: r.errorsIdentified,
    reflectionLevel: r.reflectionLevel,
  }
}
