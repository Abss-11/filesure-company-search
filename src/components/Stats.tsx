import type { Company } from '../types.ts';

/** Figures for the whole dataset; filters do not change them. */
export function Stats({ companies }: { companies: Company[] }) {
  const items = [
    ['Total companies', companies.length],
    ['Active', companies.filter((c) => c.status === 'Active').length],
    ['States', new Set(companies.map((c) => c.state)).size],
  ] as const;
  return (
    <dl className="stats">
      {items.map(([label, value]) => (
        <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
      ))}
    </dl>
  );
}
