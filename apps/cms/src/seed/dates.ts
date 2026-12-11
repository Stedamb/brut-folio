// Sample and imported work is dated by its period, because the period is all the source says:
// the last year in "2018-2022" becomes 1 January of that year. The owner corrects the day
// afterwards in the admin if it matters.
export function sortDateFromPeriod(period: string): string {
  const years = period.match(/\d{4}/g)
  if (!years) throw new Error(`No year in the period "${period}"`)
  return `${years[years.length - 1]}-01-01T00:00:00.000Z`
}
