
export const SUPPORT_CATEGORIES = [
  { value: "general", label: "General" },
  { value: "billing", label: "Billing" },
  { value: "subscription", label: "Subscription" },
  { value: "technical", label: "Technical" },
  { value: "account", label: "Account" },
  { value: "feature_request", label: "Feature Request" },
  { value: "other", label: "Other" },
];

export const SUPPORT_PRIORITIES = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
  { value: "urgent", label: "Urgent" },
];

export const SUPPORT_STATUSES = [
  { value: "open", label: "Open" },
  { value: "in_progress", label: "In Progress" },
  { value: "resolved", label: "Resolved" },
  { value: "closed", label: "Closed" },
];

export const STATUS_STYLES = {
  open: "border-blue-200 bg-blue-50 text-blue-700",
  in_progress: "border-amber-200 bg-amber-50 text-amber-700",
  resolved: "border-emerald-200 bg-emerald-50 text-emerald-700",
  closed: "border-slate-200 bg-slate-100 text-slate-600",
};

export const PRIORITY_STYLES = {
  low: "bg-slate-100 text-slate-600",
  medium: "bg-blue-50 text-blue-700",
  high: "bg-orange-50 text-orange-700",
  urgent: "bg-red-50 text-red-700",
};

export const CATEGORY_STYLES = {
  general: "bg-slate-100 text-slate-700",
  billing: "bg-emerald-50 text-emerald-700",
  subscription: "bg-violet-50 text-violet-700",
  technical: "bg-blue-50 text-blue-700",
  account: "bg-amber-50 text-amber-700",
  feature_request: "bg-cyan-50 text-cyan-700",
  other: "bg-slate-100 text-slate-600",
};

export function getStatusLabel(status) {
  return (
    SUPPORT_STATUSES.find((item) => item.value === status)?.label ||
    "Unknown"
  );
}

export function getPriorityLabel(priority) {
  return (
    SUPPORT_PRIORITIES.find((item) => item.value === priority)?.label ||
    "Medium"
  );
}

export function getCategoryLabel(category) {
  return (
    SUPPORT_CATEGORIES.find((item) => item.value === category)?.label ||
    "Other"
  );
}

export function getStatusStyle(status) {
  return STATUS_STYLES[status] || STATUS_STYLES.closed;
}

export function getPriorityStyle(priority) {
  return PRIORITY_STYLES[priority] || PRIORITY_STYLES.medium;
}

export function getCategoryStyle(category) {
  return CATEGORY_STYLES[category] || CATEGORY_STYLES.other;
}

export function formatSupportDate(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatSupportDateShort(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function getTicketReference(id) {
  if (!id) return "N/A";

  return `#${String(id).slice(0, 8).toUpperCase()}`;
}

export function getTicketInitials(name) {
  if (!name || typeof name !== "string") return "BU";

  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

export function validateTicketForm(values) {
  const errors = {};

  if (!values.subject?.trim()) {
    errors.subject = "Please enter a subject.";
  } else if (values.subject.trim().length < 5) {
    errors.subject = "Subject must contain at least 5 characters.";
  } else if (values.subject.trim().length > 150) {
    errors.subject = "Subject cannot exceed 150 characters.";
  }

  if (!values.category) {
    errors.category = "Please select a category.";
  } else if (
    !SUPPORT_CATEGORIES.some(
      (category) => category.value === values.category
    )
  ) {
    errors.category = "Please select a valid category.";
  }

  if (!values.priority) {
    errors.priority = "Please select a priority.";
  } else if (
    !SUPPORT_PRIORITIES.some(
      (priority) => priority.value === values.priority
    )
  ) {
    errors.priority = "Please select a valid priority.";
  }

  if (!values.description?.trim()) {
    errors.description = "Please describe your issue.";
  } else if (values.description.trim().length < 20) {
    errors.description =
      "Description must contain at least 20 characters.";
  } else if (values.description.trim().length > 5000) {
    errors.description =
      "Description cannot exceed 5000 characters.";
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateSupportReply(message) {
  const value = String(message || "").trim();

  if (!value) {
    return "Please enter a message.";
  }

  if (value.length < 2) {
    return "Message is too short.";
  }

  if (value.length > 5000) {
    return "Message cannot exceed 5000 characters.";
  }

  return "";
}

export function isTicketClosed(status) {
  return status === "closed";
}

export function canReplyToTicket(status) {
  return status !== "closed";
}

export function getTicketStatusDescription(status) {
  const descriptions = {
    open: "Your request has been received and is waiting for our team.",
    in_progress: "Our support team is currently working on your request.",
    resolved: "Your issue has been marked as resolved.",
    closed: "This support ticket has been closed.",
  };

  return descriptions[status] || "Ticket status is currently unavailable.";
}
