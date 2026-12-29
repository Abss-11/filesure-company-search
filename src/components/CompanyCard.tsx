import { formatDate } from '../format/date.ts';
import { highlightCin, highlightName } from '../format/highlight.ts';
import { formatInr } from '../format/inr.ts';
import { Tier, type SearchResult } from '../search/search.ts';
import { Marked } from './Marked.tsx';
import { StatusChip } from './StatusChip.tsx';

interface Props {
  result: SearchResult;
  sameName: number; // other companies with this exact name
  onOpen: (cin: string) => void;
  query: string;
}

export function CompanyCard({ result: { company, exact, field, tier }, sameName, onOpen, query }: Props) {
  return (
    <li className={exact ? 'row exact' : 'row'}>
      <div className="identity">
        {exact && (
          <span className={field === 'old_name' ? 'badge former' : 'badge'}>
            {field === 'old_name' ? 'Exact former-name match' : 'Exact match'}
          </span>
        )}
        {field === 'cin' && tier === Tier.Fuzzy && (
          <span className="badge close">Close CIN match, not what you typed</span>
        )}
        <h2>
          {/* The button is stretched over the whole row in CSS. */}
          <button type="button" className="open" onClick={() => onOpen(company.company_number)}>
            <Marked parts={highlightName(company.name, query)} />
          </button>
        </h2>
        {field === 'old_name' && (
          <p className="note">
            Formerly <Marked parts={highlightName(company.old_name, query)} />
          </p>
        )}
        <p className="cin">
          {field === 'cin' ? <Marked parts={highlightCin(company.company_number, query)} /> : company.company_number}
        </p>
        {sameName > 0 && (
          <p className="note">
            {sameName} other {sameName === 1 ? 'company has' : 'companies have'} this name. Check the CIN.
          </p>
        )}
      </div>
      <dl className="facts">
        <div><dt>State</dt><dd>{company.state}</dd></div>
        <div><dt>Incorporated</dt><dd>{formatDate(company.incorporated)}</dd></div>
        <div><dt>Paid-up capital</dt><dd>{formatInr(company.paid_up_capital_inr)}</dd></div>
        <div><dt>Status</dt><dd><StatusChip status={company.status} /></dd></div>
      </dl>
    </li>
  );
}
