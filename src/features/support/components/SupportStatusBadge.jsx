import {
  getStatusLabel,
  getStatusStyle,
  getPriorityLabel,
  getPriorityStyle,
  getCategoryLabel,
  getCategoryStyle,
} from "../utils/supportHelpers";

export function SupportStatusBadge({ status }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-semibold tracking-wide sm:text-[11px] ${getStatusStyle(status)}`}
    >
      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current" />
      <span>{getStatusLabel(status)}</span>
    </span>
  );
}

export function SupportPriorityBadge({ priority }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold tracking-wide sm:text-[11px] ${getPriorityStyle(priority)}`}
    >
      {getPriorityLabel(priority)}
    </span>
  );
}

export function SupportCategoryBadge({ category }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border border-slate-200/60 px-2 py-0.5 text-[10px] font-semibold sm:text-[11px] ${getCategoryStyle(category)}`}
    >
      {getCategoryLabel(category)}
    </span>
  );
}

export default SupportStatusBadge;
