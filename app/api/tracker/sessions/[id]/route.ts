import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import type { ApiError } from '@/types/tracker.types'

interface RouteParams {
  params: Promise<{ id: string }>
}

export async function GET(
  _request: NextRequest,
  { params }: RouteParams
): Promise<NextResponse> {
  const { id } = await params

  const session = await prisma.interactionSession.findUnique({
    where: { id },
    include: {
      resources: true,
      student: {
        select: {
          id: true,
          tempSessionToken: true,
          name: true,
          profile: true,
          anxietyLevel: true,
          completedDiagnostic: true,
          createdAt: true,
        },
      },
    },
  })

  if (!session) {
    return NextResponse.json<ApiError>(
      { error: 'Session not found' },
      { status: 404 }
    )
  }

  return NextResponse.json(session)
}
