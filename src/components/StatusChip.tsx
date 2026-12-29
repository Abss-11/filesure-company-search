/** Colour supports the text; the status is always written out. */
export function StatusChip({ status }: { status: string }) {
  return <span className={`status status-${status.toLowerCase().replace(/\s+/g, '-')}`}>{status}</span>;
}
