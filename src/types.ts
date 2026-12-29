/** One CSV row. Field names match the CSV headers exactly. */
export interface Company {
  company_number: string;
  name: string;
  old_name: string; // '' when the company was never renamed
  state: string;
  incorporated: string; // YYYY-MM-DD
  status: string;
  paid_up_capital_inr: number;
}
