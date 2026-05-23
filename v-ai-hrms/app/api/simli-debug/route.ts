/**
 * GET /api/simli-debug
 * Quick diagnostic — tests Simli token generation end-to-end.
 * Remove this route after debugging is complete.
 */
import { NextResponse } from 'next/server'

export async function GET() {
  const SIMLI_API_KEY = process.env.SIMLI_API_KEY
  const SIMLI_FACE_ID = process.env.SIMLI_FACE_ID

  // Step 1: Check env vars
  if (!SIMLI_API_KEY || !SIMLI_FACE_ID) {
    return NextResponse.json({
      status: 'FAIL',
      step: 'env_vars',
      error: `Missing: ${!SIMLI_API_KEY ? 'SIMLI_API_KEY ' : ''}${!SIMLI_FACE_ID ? 'SIMLI_FACE_ID' : ''}`,
    })
  }

  // Step 2: Call Simli API
  try {
    const res = await fetch('https://api.simli.ai/compose/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-simli-api-key': SIMLI_API_KEY,
      },
      body: JSON.stringify({
        faceId:           SIMLI_FACE_ID,
        apiVersion:       'v2',
        handleSilence:    true,
        maxSessionLength: 60,
        maxIdleTime:      30,
        audioInputFormat: 'pcm16',
      }),
    })

    const data = await res.json()

    if (!res.ok) {
      return NextResponse.json({
        status: 'FAIL',
        step: 'simli_api',
        http_status: res.status,
        simli_response: data,
      })
    }

    return NextResponse.json({
      status: 'OK',
      step: 'token_generated',
      has_token: !!data.session_token,
      token_preview: data.session_token?.slice(0, 20) + '…',
      face_id_used: SIMLI_FACE_ID,
    })

  } catch (err: any) {
    return NextResponse.json({
      status: 'FAIL',
      step: 'fetch_exception',
      error: err.message,
    })
  }
}
