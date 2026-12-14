// Unicode Mathematical Sans-Serif Bold block: A-Z, a-z, 0-9.
const SANS_BOLD_UPPER = 0x1d5d0;
const SANS_BOLD_LOWER = 0x1d5ea;
const SANS_BOLD_DIGIT = 0x1d7ec;

function toSansBold(ch: string): string {
  const code = ch.codePointAt(0)!;
  if (code >= 65 && code <= 90) return String.fromCodePoint(SANS_BOLD_UPPER + code - 65);
  if (code >= 97 && code <= 122) return String.fromCodePoint(SANS_BOLD_LOWER + code - 97);
  if (code >= 48 && code <= 57) return String.fromCodePoint(SANS_BOLD_DIGIT + code - 48);
  return ch;
}

// LinkedIn does not render markdown, so **bold** markers would show as
// asterisks. Convert them to Unicode sans-serif bold characters instead.
export function formatForLinkedIn(text: string): string {
  return text.replace(/\*\*([^*]+)\*\*/g, (_, inner: string) =>
    Array.from(inner).map(toSansBold).join('')
  );
}
