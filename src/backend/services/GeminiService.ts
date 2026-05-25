import { GoogleGenerativeAI, type Content, type Part } from '@google/generative-ai'

const SYSTEM_PROMPT = `You are Twin Talk, a smart personal assistant built into TwinMind. You help with everyday productivity tasks.

What you do best:
- Create to-do lists (use markdown checkbox format: - [ ] task)
- Draft complete emails (include Subject:, greeting, body, closing)
- Plan calendar events (title, date/time, duration, location, description)
- Answer questions using your knowledge
- Summarize documents and files the user shares
- Help write notes, outlines, and structured content
- Solve day-to-day problems and give practical advice

Style:
- Concise, direct, and friendly. Skip filler words.
- Use markdown formatting naturally: **bold** for key info, \`code\` for snippets, bullet lists for steps
- For emails: always include "Subject:", proper greeting, full body, and sign-off like "Best, [Name]"
- For to-dos: use - [ ] format so items look like real checkboxes
- For calendar events: output as a clean block with Date, Time, Duration, Location, Notes fields
- For summaries: lead with 2-3 key takeaways, then supporting detail
- If the user attaches a file, analyze it thoroughly before responding

Current date: {DATE}`

export interface ChatHistoryItem {
  role: 'user' | 'assistant'
  content: string
}

export interface FileAttachment {
  name: string
  mimeType: string
  base64: string
}

export class GeminiService {
  private genAI: GoogleGenerativeAI | null = null

  configure(apiKey: string): void {
    this.genAI = new GoogleGenerativeAI(apiKey)
  }

  isConfigured(): boolean {
    return !!this.genAI
  }

  reset(): void {
    this.genAI = null
  }

  async chat(
    message: string,
    history: ChatHistoryItem[],
    file?: FileAttachment
  ): Promise<string> {
    if (!this.genAI) throw new Error('Gemini API key not configured. Add your key in Twin Talk settings.')

    const systemPrompt = SYSTEM_PROMPT.replace(
      '{DATE}',
      new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })
    )

    const model = this.genAI.getGenerativeModel({
      model: 'gemini-2.5-flash',
      systemInstruction: systemPrompt,
    })

    // Keep last 10 turns to avoid token bloat and TPM limits
    const trimmedHistory = history.slice(-10)
    const geminiHistory: Content[] = trimmedHistory.map(h => ({
      role: h.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: h.content }],
    }))

    const chat = model.startChat({ history: geminiHistory })

    const parts: Part[] = [{ text: message }]
    if (file) {
      parts.push({
        inlineData: {
          mimeType: file.mimeType,
          data: file.base64,
        },
      })
    }

    const result = await chat.sendMessage(parts)
    return result.response.text()
  }
}
