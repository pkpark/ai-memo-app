import { NextResponse } from 'next/server'
import { GoogleGenAI } from '@google/genai'
import { SummarizeRequest } from '@/types/memo'

export const runtime = 'nodejs'

const SYSTEM_INSTRUCTION = `당신은 한국어 메모 요약 전문가입니다.
- 사용자가 작성한 메모 본문을 3~4문장의 자연스러운 한국어로 요약하세요.
- 핵심 내용·결정사항·할 일을 우선적으로 담으세요.
- 마크다운 문법(#, *, -, [] 등)은 무시하고 본문 의미만 추출하세요.
- 요약 외 다른 텍스트(인사말, "요약:" 같은 접두어)는 출력하지 마세요.`

export async function POST(req: Request) {
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) {
    return NextResponse.json({ error: 'GEMINI_API_KEY 미설정' }, { status: 500 })
  }

  let body: SummarizeRequest
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: '잘못된 요청 형식' }, { status: 400 })
  }

  const { content } = body
  if (typeof content !== 'string' || !content.trim()) {
    return NextResponse.json({ error: '본문이 비어 있습니다.' }, { status: 400 })
  }

  if (content.length > 10000) {
    return NextResponse.json({ error: '본문이 너무 깁니다. (최대 10,000자)' }, { status: 400 })
  }

  try {
    const ai = new GoogleGenAI({ apiKey })
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-lite',
      contents: content,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        temperature: 0.3,
        maxOutputTokens: 400,
      },
    })

    const summary = response.text?.trim()
    if (!summary) {
      return NextResponse.json({ error: '요약 생성 실패 (빈 응답)' }, { status: 502 })
    }

    return NextResponse.json({ summary })
  } catch (e) {
    const message = e instanceof Error ? e.message : '알 수 없는 오류'
    return NextResponse.json({ error: message }, { status: 502 })
  }
}
