import type { UrlState } from '../useUrlState.ts';
import { SORT_OPTIONS } from './Controls.tsx';

interface Props {
  values: UrlState; // already checked against the real choices
  onRemove: (patch: Partial<UrlState>) => void;
}

export function ActiveChips({ values, onRemove }: Props) {
  const sort = SORT_OPTIONS.find((o) => o.value !== '' && o.value === values.sort);
  const chips = [
    { key: 'state', label: values.state && `State: ${values.state}` },
    { key: 'status', label: values.status && `Status: ${values.status}` },
    { key: 'from', label: values.from && `From ${values.from}` },
    { key: 'to', label: values.to && `To ${values.to}` },
    { key: 'sort', label: sort ? `Sort: ${sort.label}` : '' },
  ].filter((chip) => chip.label);

  if (chips.length === 0) return null;
  return (
    <ul className="chips" aria-label="Active filters and sort">
      {chips.map((chip) => (
        <li key={chip.key}>
          <button type="button" aria-label={`Remove ${chip.label}`} onClick={() => onRemove({ [chip.key]: '' })}>
            {chip.label} <span aria-hidden="true">×</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
