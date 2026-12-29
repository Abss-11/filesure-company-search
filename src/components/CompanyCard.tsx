import { formatDate } from '../format/date.ts';
import { highlightCin, highlightName } from '../format/highlight.ts';
import { formatInr } from '../format/inr.ts';
import type { SearchResult } from '../search/search.ts';
import { Marked } from './Marked.tsx';
import { StatusChip } from './StatusChip.tsx';

interface Props {
  result: SearchResult;
  onOpen: (cin: string) => void;
  query: string;
}

export function CompanyCard({ result: { company, exact, field }, onOpen, query }: Props) {
  return (
    <li className={exact ? 'card exact' : 'card'}>
      <div className="tags">
        <StatusChip status={company.status} />
        {exact && <span className="badge">Exact match</span>}
      </div>
      <h2>
        {/* The button is stretched over the whole card in CSS. */}
        <button type="button" className="open" onClick={() => onOpen(company.company_number)}>
          <Marked parts={highlightName(company.name, query)} />
        </button>
      </h2>
      {field === 'old_name' && (
        <p className="former">
          Matched former name: <Marked parts={highlightName(company.old_name, query)} />
        </p>
      )}
      <p className="cin">
        {field === 'cin' ? <Marked parts={highlightCin(company.company_number, query)} /> : company.company_number}
      </p>
      <dl>
        <div><dt>State</dt><dd>{company.state}</dd></div>
        <div><dt>Incorporated</dt><dd>{formatDate(company.incorporated)}</dd></div>
        <div><dt>Paid-up capital</dt><dd>{formatInr(company.paid_up_capital_inr)}</dd></div>
      </dl>
    </li>
  );
}
