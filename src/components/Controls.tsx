import type { Sort } from '../search/sort.ts';
import type { UrlState } from '../useUrlState.ts';

export const SORT_OPTIONS: { value: string; label: string; sort: Sort }[] = [
  { value: '', label: 'Relevance', sort: { key: 'relevance' } },
  { value: 'capital-desc', label: 'Capital: high to low', sort: { key: 'capital', direction: 'desc' } },
  { value: 'capital-asc', label: 'Capital: low to high', sort: { key: 'capital', direction: 'asc' } },
  { value: 'date-desc', label: 'Incorporated: newest', sort: { key: 'date', direction: 'desc' } },
  { value: 'date-asc', label: 'Incorporated: oldest', sort: { key: 'date', direction: 'asc' } },
  { value: 'name-asc', label: 'Name: A to Z', sort: { key: 'name', direction: 'asc' } },
  { value: 'name-desc', label: 'Name: Z to A', sort: { key: 'name', direction: 'desc' } },
];

export interface Choices {
  states: string[];
  statuses: string[];
  years: string[];
}

interface SelectProps {
  label: string;
  value: string;
  options: string[];
  any: string;
  onChange: (value: string) => void;
}

function Select({ label, value, options, any, onChange }: SelectProps) {
  return (
    <label>
      {label}
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">{any}</option>
        {options.map((option) => <option key={option}>{option}</option>)}
      </select>
    </label>
  );
}

interface Props {
  values: UrlState;
  choices: Choices;
  onChange: (patch: Partial<UrlState>) => void;
}

export function Filters({ values, choices, onChange }: Props) {
  return (
    <>
      <Select label="State" any="All states" value={values.state} options={choices.states}
        onChange={(state) => onChange({ state })} />
      <Select label="Status" any="All statuses" value={values.status} options={choices.statuses}
        onChange={(status) => onChange({ status })} />
      <Select label="Incorporated from" any="Any year" value={values.from} options={choices.years}
        onChange={(from) => onChange({ from })} />
      <Select label="Incorporated to" any="Any year" value={values.to} options={choices.years}
        onChange={(to) => onChange({ to })} />
    </>
  );
}
