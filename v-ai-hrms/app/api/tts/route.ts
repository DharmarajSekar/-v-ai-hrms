/**
 * POST /api/tts
 *
 * Server-side text-to-speech using Google Cloud TTS.
 * Returns raw PCM16 audio at 16 kHz — exactly what Simli's sendAudioData() expects.
 *
 * Free tier: 1M characters/month (standard) · 4M chars/month (Neural2/WaveNet)
 * Voice: en-IN-Neural2-A — Indian English female, suits the "Meera" persona.
 *
 * Env var required: GOOGLE_TTS_KEY (Google Cloud API key with TTS API enabled)
 */

import { NextRequest, NextResponse } from 'next/server'

const GOOGLE_TTS_KEY = process.env.GOOGLE_TTS_KEY!

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const text: string = body?.text?.trim()

    if (!text) {
      return NextResponse.json({ error: 'Missing text' }, { status: 400 })
    }

    if (!GOOGLE_TTS_KEY) {
      console.error('[TTS] GOOGLE_TTS_KEY not set')
      return NextResponse.json({ error: 'TTS not configured' }, { status: 503 })
    }

    const res = await fetch(
      `https://texttospeech.googleapis.com/v1/text:synthesize?key=${GOOGLE_TTS_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          input: { text },
          voice: {
            languageCode: 'en-IN',
            name:         'en-IN-Neural2-A',   // Indian English female — Meera persona
            ssmlGender:   'FEMALE',
          },
          audioConfig: {
            audioEncoding:  'LINEAR16',   // PCM16 — exactly what Simli needs
            sampleRateHertz: 16000,       // 16 kHz — exactly what Simli needs
            speakingRate:    1.05,        // slightly faster feels natural in interviews
            pitch:           1.0,
            effectsProfileId: ['headphone-class-device'],
          },
        }),
      }
    )

    if (!res.ok) {
      const err = await res.text()
      console.error(`[TTS] Google TTS error ${res.status}:`, err)
      return NextResponse.json({ error: 'TTS upstream error' }, { status: 502 })
    }

    const data = await res.json()

    // Google returns base64-encoded PCM16 — decode to raw bytes for Simli
    const audioBase64: string = data.audioContent
    if (!audioBase64) {
      console.error('[TTS] No audioContent in Google TTS response')
      return NextResponse.json({ error: 'Empty TTS response' }, { status: 502 })
    }

    const audioBuffer = Buffer.from(audioBase64, 'base64')

    return new NextResponse(audioBuffer, {
      status: 200,
      headers: {
        'Content-Type':   'audio/pcm',
        'Content-Length': String(audioBuffer.byteLength),
        'Cache-Control':  'no-store',
      },
    })

  } catch (err: any) {
    console.error('[TTS] Unexpected error:', err)
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
