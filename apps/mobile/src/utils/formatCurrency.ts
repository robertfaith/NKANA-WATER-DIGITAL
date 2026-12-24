/** 125 -> "ZMW 125.00", 12500.5 -> "ZMW 12,500.50" */
export function formatCurrency(amount: number, currency = "ZMW"): string {
  const [whole, cents] = Math.abs(amount).toFixed(2).split(".");
  const withCommas = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${amount < 0 ? "-" : ""}${currency} ${withCommas}.${cents}`;
}
