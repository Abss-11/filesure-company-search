import type { Company } from '../types.ts';

/** Other companies in the same state, nearest in paid-up capital first. */
export function similarCompanies(all: Company[], company: Company, limit = 5): Company[] {
  const gap = (c: Company) => Math.abs(c.paid_up_capital_inr - company.paid_up_capital_inr);
  return all
    .filter((c) => c.state === company.state && c.company_number !== company.company_number)
    .sort((a, b) => gap(a) - gap(b) || a.name.localeCompare(b.name) || a.company_number.localeCompare(b.company_number))
    .slice(0, limit);
}
