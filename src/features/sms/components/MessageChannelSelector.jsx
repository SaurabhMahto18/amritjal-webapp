import { MessageCircle, MessageSquare, CheckCircle2 } from "lucide-react";

const CHANNELS = [
  {
    value: "message",
    label: "Transactional SMS",
    subtitle: "DLT-approved text alert via carrier",
    badge: "SMS",
    icon: MessageSquare,
    activeCard:
      "border-[#4F46E5] bg-indigo-50/60 ring-1 ring-[#4F46E5]/20 text-slate-900",
    activeIconBg: "bg-[#4F46E5] text-white",
    activeCheck: "text-[#4F46E5]",
  },
  {
    value: "whatsapp",
    label: "WhatsApp Business",
    subtitle: "Instant rich receipt & jar summary",
    badge: "POPULAR",
    icon: MessageCircle,
    activeCard:
      "border-emerald-500 bg-emerald-50/60 ring-1 ring-emerald-500/20 text-slate-900",
    activeIconBg: "bg-emerald-600 text-white",
    activeCheck: "text-emerald-600",
  },
];

export default function MessageChannelSelector({
  value = "message",
  onChange,
  disabled = false,
}) {
  return (
    <div>
      <div className="mb-2.5 flex items-center justify-between">
        <p className="text-xs font-bold tracking-wider text-slate-500 uppercase">
          Preferred Delivery Channel
        </p>
        <span className="text-[11px] font-medium text-slate-400">
          1 credit / message
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {CHANNELS.map((item) => {
          const {
            value: channel,
            label,
            subtitle,
            badge,
            icon: Icon,
            activeCard,
            activeIconBg,
            activeCheck,
          } = item;
          const active = value === channel;

          return (
            <button
              key={channel}
              type="button"
              disabled={disabled}
              onClick={() => onChange?.(channel)}
              aria-pressed={active}
              className={`group flex items-center justify-between gap-3 rounded-2xl border p-3.5 text-left transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
                active
                  ? activeCard
                  : "border-slate-200/80 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50/70"
              }`}
            >
              <div className="flex min-w-0 items-center gap-3">
                <span
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors ${
                    active
                      ? activeIconBg
                      : "bg-slate-100 text-slate-600 group-hover:bg-[#0F1423] group-hover:text-white"
                  }`}
                >
                  <Icon size={18} />
                </span>

                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-sm font-bold text-slate-900">
                      {label}
                    </span>
                    <span
                      className={`rounded-md px-1.5 py-0.5 text-[9px] font-bold tracking-wide uppercase ${
                        channel === "whatsapp"
                          ? "bg-emerald-100/80 text-emerald-700"
                          : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {badge}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-xs text-slate-500">
                    {subtitle}
                  </p>
                </div>
              </div>

              <span className="shrink-0">
                {active ? (
                  <CheckCircle2 className={`h-5 w-5 ${activeCheck}`} />
                ) : (
                  <span className="block h-5 w-5 rounded-full border-2 border-slate-200 group-hover:border-slate-300" />
                )}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
