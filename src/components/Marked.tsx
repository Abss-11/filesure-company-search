import type { Part } from '../format/highlight.ts';

export function Marked({ parts }: { parts: Part[] }) {
  return parts.map((part, i) => (part.hit ? <mark key={i}>{part.text}</mark> : part.text));
}
