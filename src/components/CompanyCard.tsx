import { formatDate } from '../format/date.ts';
import { formatInr } from '../format/inr.ts';
import type { SearchResult } from '../search/search.ts';

interface Props {
  result: SearchResult;
  onOpen: (cin: string) => void;
}

export function CompanyCard({ result: { company, exact, field }, onOpen }: Props) {
  return (
    <li className={exact ? 'card exact' : 'card'}>
      {exact && <span className="badge">Exact match</span>}
      <h2>
        {/* The button is stretched over the whole card in CSS. */}
        <button type="button" className="open" onClick={() => onOpen(company.company_number)}>
          {company.name}
        </button>
      </h2>
      {field === 'old_name' && <p className="former">Matched former name: {company.old_name}</p>}
      <p className="cin">{company.company_number}</p>
      <dl>
        <div><dt>State</dt><dd>{company.state}</dd></div>
        <div><dt>Status</dt><dd>{company.status}</dd></div>
        <div><dt>Incorporated</dt><dd>{formatDate(company.incorporated)}</dd></div>
        <div><dt>Paid-up capital</dt><dd>{formatInr(company.paid_up_capital_inr)}</dd></div>
      </dl>
    </li>
  );
}
