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
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${getStatusStyle(status)}`}
    >
      <span className="size-1.5 shrink-0 rounded-full bg-current" />
      {getStatusLabel(status)}
    </span>
  );
}

export function SupportPriorityBadge({ priority }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${getPriorityStyle(priority)}`}
    >
      {getPriorityLabel(priority)}
    </span>
  );
}

export function SupportCategoryBadge({ category }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium ${getCategoryStyle(category)}`}
    >
      {getCategoryLabel(category)}
    </span>
  );
}

export default SupportStatusBadge;