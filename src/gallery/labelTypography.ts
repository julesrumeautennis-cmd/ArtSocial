import type { Placement } from '../core/types'

type Role = 'title' | 'detail' | 'body'
type Paragraph = { text: string; separator: string; role: Role; direction: CanvasDirection }

const graphemes = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : undefined
const words = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter(undefined, { granularity: 'word' }) : undefined
const rtl = /[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}\p{Script=Nko}\p{Script=Adlam}]/u
const fonts = { title: '400 SIZEpx "Instrument Serif", Georgia, serif', detail: '550 SIZEpx "DM Sans", sans-serif', body: '400 SIZEpx "DM Sans", sans-serif' }

export function hasLabelText(p: Placement): p is Placement & { text: string } {
  return !p.artworkId && !!p.text
}

export function labelParagraphs(text: string): Paragraph[] {
  const lines = text.split(/\r\n|[\n\r\u2028\u2029]/u)
  const separators = text.match(/\r\n|[\n\r\u2028\u2029]/gu) || []
  const first = lines.findIndex(s => /\S/u.test(s))
  const title = first >= 0 && [...lines[first]].length <= 96
  const detail = title && lines.slice(first + 2).some(s => /\S/u.test(s))
  return lines.map((line, i) => {
    const role = i === first && title ? 'title' : i === first + 1 && detail && [...line].length <= 72 ? 'detail' : 'body'
    const letter = line.match(/\p{Letter}/u)?.[0] || ''
    return { text: line, separator: separators[i] || '', role, direction: rtl.test(letter) ? 'rtl' : 'ltr' }
  })
}

let fontLoad: Promise<unknown> | undefined
export function labelFontsReady() {
  if (!fontLoad) fontLoad = Promise.allSettled([
    document.fonts.load('400 20px "Instrument Serif"'),
    document.fonts.load('400 16px "DM Sans"'),
    document.fonts.load('550 16px "DM Sans"'),
  ])
  return fontLoad
}

export function sizeLabelCanvas(canvas: HTMLCanvasElement, width: number, height: number, limit = 1200) {
  const longest = Math.max(width, height)
  const pixels = Math.min(limit, Math.max(512, Math.ceil(longest * 2400)))
  canvas.width = Math.max(1, Math.round(pixels * width / longest))
  canvas.height = Math.max(1, Math.round(pixels * height / longest))
}

// Preserve whitespace and grapheme clusters when an unbroken string needs to wrap.
function wrap(ctx: CanvasRenderingContext2D, tokens: string[], width: number) {
  const lines: string[] = []
  let line = ''
  for (const token of tokens) {
    if (ctx.measureText(line + token).width <= width) { line += token; continue }
    if (line) { lines.push(line); line = '' }
    if (ctx.measureText(token).width <= width) { line = token; continue }
    const symbols = graphemes ? Array.from(graphemes.segment(token), part => part.segment) : [...token]
    for (const symbol of symbols) {
      if (line && ctx.measureText(line + symbol).width > width) { lines.push(line); line = '' }
      line += symbol
    }
  }
  lines.push(line)
  return lines
}

export function paintLabelInk(canvas: HTMLCanvasElement, text: string) {
  const context = canvas.getContext('2d')
  if (!context) return
  const ctx = context
  const { width, height } = canvas
  const mx = Math.min(width * .078, height * .15), my = Math.min(height * .12, width * .085)
  const innerWidth = width - 2 * mx, innerHeight = height - 2 * my
  const paragraphs = labelParagraphs(text).map(p => ({
    ...p, tokens: words ? Array.from(words.segment(p.text), part => part.segment) : p.text.match(/\s+|\S+/gu) || [],
  }))
  function typeset(bodySize: number) {
    let total = 0, widest = 0
    const lines: { text: string; font: string; direction: CanvasDirection; y: number }[] = []
    for (const p of paragraphs) {
      const size = bodySize * (p.role === 'title' ? 1.68 : 1)
      const font = fonts[p.role].replace('SIZE', size.toFixed(5))
      ctx.font = font
      ctx.direction = p.direction
      for (const line of wrap(ctx, p.tokens, innerWidth)) {
        widest = Math.max(widest, ctx.measureText(line).width)
        lines.push({ text: line, font, direction: p.direction, y: total + size * .88 })
        total += line ? size * 1.28 : bodySize * .82
      }
      if (p.role === 'title') total += bodySize * .45
      if (p.role === 'detail') total += bodySize * .23
    }
    return { lines, total, fits: widest <= innerWidth && total <= innerHeight }
  }
  let high = Math.min(height * .089, width * .041)
  let layout = typeset(high)
  if (!layout.fits) {
    let low = 0
    for (let i = 0; i < 15; i++) {
      const size = (high + low) / 2
      if (typeset(size).fits) low = size
      else high = size
    }
    layout = typeset(low)
  }
  ctx.clearRect(0, 0, width, height)
  ctx.fillStyle = '#262925'
  ctx.textBaseline = 'alphabetic'
  const top = Math.max(my, (height - layout.total) / 2)
  for (const line of layout.lines) {
    ctx.font = line.font
    ctx.direction = line.direction
    ctx.textAlign = line.direction === 'rtl' ? 'right' : 'left'
    ctx.fillText(line.text, line.direction === 'rtl' ? width - mx : mx, top + line.y)
  }
}
