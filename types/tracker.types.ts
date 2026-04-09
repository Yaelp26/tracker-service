export type { InteractionSessionInput } from '@/lib/schemas/session.schema'
export type { ResourceInteractionInput } from '@/lib/schemas/resource.schema'

export interface CreateSessionResponse {
  sessionId: string
  studentId: string
  sessionNumber: number
}

export interface ApiError {
  error: string
  details?: unknown
}
