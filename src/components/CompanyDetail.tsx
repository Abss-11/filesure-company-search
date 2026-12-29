import { useLayoutEffect, useRef } from 'react';
import { formatDate } from '../format/date.ts';
import { formatInr } from '../format/inr.ts';
import type { Company } from '../types.ts';
import { CopyButton } from './CopyButton.tsx';
import { StatusChip } from './StatusChip.tsx';

interface Props {
  company: Company | undefined; // undefined when the link has an unknown CIN
  similar: Company[];
  onOpen: (cin: string) => void;
  onClose: () => void;
  cin: string; // as asked for in the URL
  total: number;
}

export function CompanyDetail({ company, similar, onOpen, onClose, cin, total }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  // A layout effect, so that close() runs while the dialog is still in the page.
  // Closing it after removal would not return focus to the card.
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close(); // also returns focus to the card
  }, []);

  return (
    <dialog
      ref={ref}
      className="detail"
      aria-labelledby="detail-title"
      onCancel={(e) => { e.preventDefault(); onClose(); }} // Esc key
      onClose={() => { if (!ref.current?.open) onClose(); }}
      onClick={(e) => { if (e.target === ref.current) onClose(); }} // backdrop
    >
      <div className="detail-body">
        <button type="button" onClick={onClose}>← Back to results</button>
        {!company ? (
          <>
            <h2 id="detail-title">Company not found</h2>
            <p>
              No company with CIN “{cin.length > 30 ? `${cin.slice(0, 30)}…` : cin}” is in this sample of{' '}
              {total} made-up companies.
            </p>
            <p>Check the CIN, or go back and search by name.</p>
          </>
        ) : (
          <>
            <h2 id="detail-title">{company.name}</h2>
            {company.old_name && <p className="note">formerly {company.old_name}</p>}
            <p className="detail-status"><StatusChip status={company.status} /></p>
            <div className="cin-box">
              <span className="caption">CIN</span>
              <span className="mono">{company.company_number}</span>
              <CopyButton text={company.company_number} label="Copy CIN" />
            </div>
            <dl>
              <div><dt>State</dt><dd>{company.state}</dd></div>
              <div><dt>Incorporated</dt><dd>{formatDate(company.incorporated)}</dd></div>
              <div>
                <dt>Paid-up capital</dt>
                <dd>{formatInr(company.paid_up_capital_inr)}</dd>
                <dd className="caption">Rs {company.paid_up_capital_inr.toLocaleString('en-IN')}</dd>
              </div>
            </dl>
            {similar.length > 0 && (
              <section className="similar" aria-labelledby="similar-title">
                <h3 id="similar-title">Similar companies</h3>
                <p className="note">Same state, similar paid-up capital ({company.state})</p>
                <ul>
                  {similar.map((c) => (
                    <li key={c.company_number}>
                      <button type="button" onClick={() => onOpen(c.company_number)}>
                        <strong>{c.name}</strong>
                        <span>{c.company_number} · {c.status} · {formatInr(c.paid_up_capital_inr)}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </>
        )}
      </div>
    </dialog>
  );
}
