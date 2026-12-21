// Indian fiscal year: Apr-Mar. Q1=Apr-Jun, Q2=Jul-Sep, Q3=Oct-Dec, Q4=Jan-Mar
// (Q4 belongs to the fiscal year that started the previous April).
//
// Returns plain 'YYYY-MM-DD HH:MM:SS' local date strings (not Date objects) for
// the SQL range bounds — avoids the UTC-shift footgun documented in config/db.js
// (a Date built from local y/m/d can render as the previous day once serialized).

function pad(n) {
  return String(n).padStart(2, "0");
}

export function getFiscalQuarter(date = new Date()) {
  const d = new Date(date);
  const month = d.getMonth(); // 0-11
  const calendarYear = d.getFullYear();

  const fyStartYear = month >= 3 ? calendarYear : calendarYear - 1; // April (3) starts the FY
  const quarter = Math.floor(((month + 9) % 12) / 3) + 1; // Apr-Jun=1, Jul-Sep=2, Oct-Dec=3, Jan-Mar=4

  const fyLabel = `FY${String(fyStartYear).slice(-2)}-${String(fyStartYear + 1).slice(-2)}`;
  const label = `${fyLabel} Q${quarter}`;

  const quarterStartMonth = (3 + (quarter - 1) * 3) % 12; // 0-indexed month the quarter starts in
  const startYear = quarterStartMonth >= 3 ? fyStartYear : fyStartYear + 1;

  const startDate = new Date(startYear, quarterStartMonth, 1);
  const endDate = new Date(startYear, quarterStartMonth + 3, 0); // last day of the quarter

  const startDateStr = `${startDate.getFullYear()}-${pad(startDate.getMonth() + 1)}-${pad(startDate.getDate())} 00:00:00`;
  const endDateStr = `${endDate.getFullYear()}-${pad(endDate.getMonth() + 1)}-${pad(endDate.getDate())} 23:59:59`;

  return { label, startDate: startDateStr, endDate: endDateStr };
}
