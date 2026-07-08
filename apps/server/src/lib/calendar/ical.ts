// Minimal RFC 5545 (iCalendar) generator — just enough for a week of dinner
// VEVENTs, for households that don't want to link Google Calendar. No
// external dependency; the format is simple enough to hand-roll correctly
// as long as TEXT values are escaped and lines are folded.

function escapeText(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
}

// iCalendar requires CRLF line endings and folds lines longer than 75
// octets by inserting "\r\n " before the continuation — without this, some
// calendar apps (notably older Outlook versions) silently truncate long
// SUMMARY/DESCRIPTION values.
function foldLine(line: string): string {
  if (line.length <= 75) return line;
  const chunks: string[] = [];
  let rest = line;
  while (rest.length > 75) {
    chunks.push(rest.slice(0, 75));
    rest = " " + rest.slice(75);
  }
  chunks.push(rest);
  return chunks.join("\r\n");
}

function toIcsDateTime(iso: string): string {
  return iso.replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

export interface IcsEvent {
  uid: string;
  summary: string;
  description?: string;
  start: string; // ISO datetime, UTC
  end: string; // ISO datetime, UTC
}

export function buildIcs(calendarName: string, events: IcsEvent[]): string {
  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//FamilyPlate//Meal Plan Export//EN",
    "CALSCALE:GREGORIAN",
    `X-WR-CALNAME:${escapeText(calendarName)}`,
  ];

  for (const event of events) {
    lines.push(
      "BEGIN:VEVENT",
      `UID:${event.uid}`,
      `DTSTAMP:${toIcsDateTime(new Date().toISOString())}`,
      `DTSTART:${toIcsDateTime(event.start)}`,
      `DTEND:${toIcsDateTime(event.end)}`,
      `SUMMARY:${escapeText(event.summary)}`,
    );
    if (event.description) {
      lines.push(`DESCRIPTION:${escapeText(event.description)}`);
    }
    lines.push("END:VEVENT");
  }

  lines.push("END:VCALENDAR");

  return lines.map(foldLine).join("\r\n") + "\r\n";
}
