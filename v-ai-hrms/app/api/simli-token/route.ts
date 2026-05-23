/**
 * POST /api/simli-token
 *
 * Generates a Simli session token server-side.
 * Keeps SIMLI_API_KEY and SIMLI_FACE_ID out of the browser.
 *
 * Correct Simli endpoint: POST https://api.simli.ai/compose/token
 * Auth: x-simli-api-key header (NOT in body)
 *
 * Returns: { session_token: string }
 */

import { NextResponse } from 'next/server'

const SIMLI_API_KEY = process.env.SIMLI_API_KEY!
const SIMLI_FACE_ID = process.env.SIMLI_FACE_ID!

export async function POST() {
  try {
    if (!SIMLI_API_KEY || !SIMLI_FACE_ID) {
      console.error('[Simli-Token] SIMLI_API_KEY or SIMLI_FACE_ID not set')
      return NextResponse.json({ error: 'Simli not configured' }, { status: 503 })
    }

    const res = await fetch('https://api.simli.ai/compose/token', {
      method: 'POST',
      headers: {
        'Content-Type':   'application/json',
        'x-simli-api-key': SIMLI_API_KEY,   // API key in header, not body
      },
      body: JSON.stringify({
        faceId:           SIMLI_FACE_ID,
        apiVersion:       'v2',          // required field
        handleSilence:    true,
        maxSessionLength: 7200,           // 2 hours — covers longest interviews
        maxIdleTime:      300,           // 5 min fallback; keepalive prevents this firing
        audioInputFormat: 'pcm16',       // PCM16 — what our TTS route returns
      }),
    })

    const data = await res.json()

    if (!res.ok) {
      console.error(`[Simli-Token] API error ${res.status}:`, data)
      return NextResponse.json(
        { error: data?.detail || 'Failed to create Simli session' },
        { status: 502 }
      )
    }

    if (!data.session_token) {
      console.error('[Simli-Token] No session_token in response:', data)
      return NextResponse.json({ error: 'No session_token returned' }, { status: 502 })
    }

    console.log('[Simli-Token] Token generated successfully')
    return NextResponse.json({ session_token: data.session_token })

  } catch (err: any) {
    console.error('[Simli-Token] Unexpected error:', err)
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
