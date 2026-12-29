import type { Company } from '../types.ts';

/** One quiet line about the whole dataset; filters do not change it. */
export function Stats({ companies }: { companies: Company[] }) {
  const active = companies.filter((c) => c.status === 'Active').length;
  const states = new Set(companies.map((c) => c.state)).size;
  return (
    <p className="stats">
      {companies.length} sample companies · {active} active · {states} states
    </p>
  );
}
