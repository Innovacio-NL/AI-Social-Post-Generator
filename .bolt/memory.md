# Project memory

## Product intent & audience

- AI-assisted LinkedIn post generator (Vite + React + Tailwind). Users generate posts from questions/prompts, save drafts, review past posts, and copy final text to LinkedIn.
- Post quality on LinkedIn matters: formatting must survive pasting into LinkedIn (which doesn't render Markdown).

## Brand personality & voice

- (No explicit brand voice established yet; inferred focus on polished, production-ready output.)

## Visual design & UX direction

- Post output is rendered in a modal with `white-space: pre-wrap` to preserve AI-generated line breaks exactly.
- Uses JSX + Tailwind + lucide-react icons (per template conventions in `.bolt/prompt`).

## Decisions, constraints & rationale

- `formatForLinkedIn()` utility converts Markdown `**text**` to Unicode sans-serif bold characters; applied at display and copy-to-clipboard time, since LinkedIn strips Markdown styling.
- Formatting is applied at render/copy time only — saved drafts and past posts retain original `**` markers in storage; only newly displayed content is transformed.
- Verified: no regex or sanitizer strips non-ASCII/emojis from AI responses (only `<think>`-tag cleanup regexes exist in the question generator); intentionally left absent to preserve emojis and Unicode bold.
- Verified: LinkedIn platformGuide does not forbid emojis — no changes needed there.

## Open questions & assumptions

- Should drafts/past posts ever be retroactively migrated to store formatted Unicode text, or keep markers in storage indefinitely?
- Whether other platforms (if added later) need their own formatters analogous to `formatForLinkedIn()`.
- Assumption: Unicode bold characters are acceptable to the user's audience despite minor accessibility/screen-reader tradeoffs.