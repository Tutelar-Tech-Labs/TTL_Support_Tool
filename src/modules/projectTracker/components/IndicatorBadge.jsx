import { visualIndicator, INDICATOR_STYLES } from "../statusConfig";

export default function IndicatorBadge({ row }) {
  const indicator = visualIndicator(row);
  return (
    <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full whitespace-nowrap ${INDICATOR_STYLES[indicator]}`}>
      {indicator}
    </span>
  );
}
