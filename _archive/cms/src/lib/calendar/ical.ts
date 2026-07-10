// Ported verbatim from apps/server/src/lib/calendar/ical.ts — pure string
// building, no DB dependency, nothing about this changes under Payload.

function escapeText(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n')
}

function foldLine(line: string): string {
  if (line.length <= 75) return line
  const chunks: string[] = []
  let rest = line
  while (rest.length > 75) {
    chunks.push(rest.slice(0, 75))
    rest = ' ' + rest.slice(75)
  }
  chunks.push(rest)
  return chunks.join('\r\n')
}

function toIcsDateTime(iso: string): string {
  return iso.replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z')
}

export interface IcsEvent {
  uid: string
  summary: string
  description?: string
  start: string
  end: string
}

export function buildIcs(calendarName: string, events: IcsEvent[]): string {
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//FamilyPlate//Meal Plan Export//EN',
    'CALSCALE:GREGORIAN',
    `X-WR-CALNAME:${escapeText(calendarName)}`,
  ]

  for (const event of events) {
    lines.push(
      'BEGIN:VEVENT',
      `UID:${event.uid}`,
      `DTSTAMP:${toIcsDateTime(new Date().toISOString())}`,
      `DTSTART:${toIcsDateTime(event.start)}`,
      `DTEND:${toIcsDateTime(event.end)}`,
      `SUMMARY:${escapeText(event.summary)}`,
    )
    if (event.description) {
      lines.push(`DESCRIPTION:${escapeText(event.description)}`)
    }
    lines.push('END:VEVENT')
  }

  lines.push('END:VCALENDAR')

  return lines.map(foldLine).join('\r\n') + '\r\n'
}

export function computeEventTimes(
  weekStart: string,
  dayOfWeek: number,
  mealTime: string,
  durationMinutes: number,
): { start: string; end: string } {
  const startDate = new Date(`${weekStart}T00:00:00Z`)
  startDate.setUTCDate(startDate.getUTCDate() + dayOfWeek)
  const [hours, minutes] = mealTime.split(':').map(Number)
  startDate.setUTCHours(hours, minutes, 0, 0)

  const endDate = new Date(startDate.getTime() + Math.max(durationMinutes, 30) * 60_000)

  return { start: startDate.toISOString(), end: endDate.toISOString() }
}
