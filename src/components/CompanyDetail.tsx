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
}

export function CompanyDetail({ company, similar, onOpen, onClose }: Props) {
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
          <h2 id="detail-title">Company not found</h2>
        ) : (
          <>
            <h2 id="detail-title">{company.name}</h2>
            {company.old_name && <p className="former">formerly {company.old_name}</p>}
            <dl>
              <div>
                <dt>CIN</dt>
                <dd className="mono">{company.company_number}</dd>
                <dd><CopyButton text={company.company_number} label="Copy CIN" /></dd>
              </div>
              <div><dt>Name</dt><dd>{company.name}</dd></div>
              <div><dt>Former name</dt><dd>{company.old_name || 'None'}</dd></div>
              <div><dt>State</dt><dd>{company.state}</dd></div>
              <div><dt>Status</dt><dd><StatusChip status={company.status} /></dd></div>
              <div><dt>Incorporated</dt><dd>{formatDate(company.incorporated)}</dd></div>
              <div><dt>Paid-up capital</dt><dd>{formatInr(company.paid_up_capital_inr)}</dd></div>
            </dl>
            {similar.length > 0 && (
              <section className="similar" aria-labelledby="similar-title">
                <h3 id="similar-title">Similar companies in {company.state}</h3>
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
