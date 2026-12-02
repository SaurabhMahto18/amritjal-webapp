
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
      className={`inline-flex items-center border px-2.5 py-1 text-xs font-semibold ${getStatusStyle(status)}`}
    >
      <span className="mr-1.5 size-1.5 bg-current" />
      {getStatusLabel(status)}
    </span>
  );
}

export function SupportPriorityBadge({ priority }) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-1 text-xs font-semibold ${getPriorityStyle(priority)}`}
    >
      {getPriorityLabel(priority)}
    </span>
  );
}

export function SupportCategoryBadge({ category }) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-1 text-xs font-medium ${getCategoryStyle(category)}`}
    >
      {getCategoryLabel(category)}
    </span>
  );
}

export default SupportStatusBadge;
