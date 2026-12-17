import { ChevronRight } from "lucide-react";

export default function CustomerListItem({
  customer,
  selected = false,
  onClick,
}) {
  const name =
    customer?.name ||
    customer?.customer_name ||
    "Unnamed Customer";

  const mobile =
    customer?.phone ||
    customer?.mobile ||
    customer?.mobile_number ||
    "";

  const area = customer?.area || customer?.route || "";
  const initial = name.trim().charAt(0).toUpperCase() || "C";

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`group flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-all ${
        selected
          ? "border-indigo-200 bg-indigo-50/80 shadow-2xs"
          : "border-transparent bg-white hover:border-slate-200/70 hover:bg-slate-50/90"
      }`}
    >
      {/* Initial Avatar */}
      <span
        className={`flex size-10 shrink-0 items-center justify-center rounded-xl text-sm font-bold transition-colors ${
          selected
            ? "bg-[#4F46E5] text-white shadow-xs"
            : "bg-slate-100 text-slate-700 group-hover:bg-[#0F1423] group-hover:text-white"
        }`}
      >
        {initial}
      </span>

      {/* Customer Name & Contact */}
      <span className="min-w-0 flex-1">
        <span
          className={`block truncate text-sm font-semibold ${
            selected ? "text-indigo-950" : "text-slate-900"
          }`}
        >
          {name}
        </span>

        {(mobile || area) && (
          <span className="mt-0.5 block truncate text-xs text-slate-500">
            {mobile}
            {mobile && area ? ` • ${area}` : area}
          </span>
        )}
      </span>

      {/* Channel Badge + Chevron */}
      <span className="flex shrink-0 items-center gap-1.5">
        {typeof customer?.whatsapp_enabled === "boolean" && (
          <span
            className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase ${
              customer.whatsapp_enabled
                ? "bg-emerald-50 text-emerald-700"
                : "bg-slate-100 text-slate-400"
            }`}
          >
            WA
          </span>
        )}

        <ChevronRight
          size={18}
          className={`transition-transform ${
            selected
              ? "translate-x-0.5 text-[#4F46E5]"
              : "text-slate-400 group-hover:text-slate-600"
          }`}
        />
      </span>
    </button>
  );
}
