const GSM7_CHARSET = /^[ -~\n\r\t]*$/
const GSM7_MAX_SINGLE = 160
const GSM7_MAX_MULTI = 153
const UCS2_MAX_SINGLE = 70
const UCS2_MAX_MULTI = 67

export function isGSM7(text: string): boolean {
  return GSM7_CHARSET.test(text)
}

export function calculateSMSSegments(text: string): { segments: number; characterCount: number; isUnicode: boolean } {
  const characterCount = text.length
  const isUnicode = !isGSM7(text)
  const maxSingle = isUnicode ? UCS2_MAX_SINGLE : GSM7_MAX_SINGLE
  const maxMulti = isUnicode ? UCS2_MAX_MULTI : GSM7_MAX_MULTI

  let segments: number
  if (characterCount === 0) {
    segments = 0
  } else if (characterCount <= maxSingle) {
    segments = 1
  } else {
    segments = Math.ceil(characterCount / maxMulti)
  }

  return { segments, characterCount, isUnicode }
}

export function replaceVariables(template: string, values: Record<string, string>): string {
  return template.replace(/\{\{(\w+)\}\}/g, (match, key) => values[key] ?? match)
}
