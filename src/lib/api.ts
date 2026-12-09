import 'server-only'
import { NextResponse } from 'next/server'
import { getCurrentUser, type SessionUser } from './auth/session'
import { AttemptError } from './attempts'

export const jsonError = (code: string, status: number) => NextResponse.json({ error: code }, { status })

export class HttpError extends Error {
  constructor(public code: string, public status: number) { super(code) }
}

export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser()
  if (!user) throw new HttpError('unauthorized', 401)
  return user
}

export async function readJson<T>(req: Request): Promise<T> {
  try {
    return (await req.json()) as T
  } catch {
    throw new HttpError('invalid_json', 400)
  }
}

/** Enveloppe commune : convertit les erreurs métier en réponses JSON. */
export function handler<A extends unknown[]>(fn: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    try {
      return await fn(...args)
    } catch (e) {
      if (e instanceof HttpError || e instanceof AttemptError) return jsonError(e.code, e.status)
      console.error(e)
      return jsonError('server_error', 500)
    }
  }
}
