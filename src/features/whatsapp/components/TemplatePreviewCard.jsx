import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useRef } from "react";
import {
  MessageSquareText,
  Sparkles,
  RotateCcw,
  CheckCheck,
  User,
} from "lucide-react";
import {
  DEFAULT_WHATSAPP_TEMPLATES,
  TEMPLATE_VARIABLES,
  renderWhatsAppMessage,
} from "../utils/whatsappTemplates";

export default function TemplatePreviewCard({
  selectedTemplateId,
  onSelectTemplate,
  templateBody,
  onChangeBody,
  previewCustomer,
  businessName,
}) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const textareaRef = useRef(null);

  const handleInsertVariable = (token) => {
    const el = textareaRef.current;
    if (!el) {
      onChangeBody(`${templateBody} ${token}`.trim());
      return;
    }

    const start = el.selectionStart ?? templateBody.length;
    const end = el.selectionEnd ?? templateBody.length;
    const updated =
      templateBody.slice(0, start) + token + templateBody.slice(end);
    onChangeBody(updated);

    requestAnimationFrame(() => {
      el.focus();
      const cursor = start + token.length;
      el.setSelectionRange(cursor, cursor);
    });
  };

  const handleResetTemplate = () => {
    const preset = DEFAULT_WHATSAPP_TEMPLATES.find(
      (t) => t.id === selectedTemplateId
    );
    if (preset) {
      onChangeBody(preset.body);
    }
  };

  const liveRenderedText = renderWhatsAppMessage(
    templateBody,
    previewCustomer,
    businessName
  );

  return (
    <aside className="space-y-3.5 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <MessageSquareText size={16} />
          </span>
          <div>
            <h2 className="text-sm font-bold text-slate-900">{amritStaticT("Message Composer")}</h2>
            <p className="text-[11px] text-slate-500">
              Customize template & preview live
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleResetTemplate}
          title={amritStaticT("Reset to default template")}
          className="inline-flex h-8 items-center gap-1 rounded-xl border border-slate-200 bg-[#faf8f5] px-2.5 text-[11px] font-semibold text-slate-600 transition hover:bg-slate-100"
        >
          <RotateCcw size={12} />
          <span>{amritStaticT("Reset")}</span>
        </button>
      </div>

      {/* Preset Selector */}
      <div>
        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">{amritStaticT("Select Template Preset")}</label>
        <select
          value={selectedTemplateId}
          onChange={(e) => onSelectTemplate(e.target.value)}
          className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-[#faf8f5]/70 px-3 text-xs font-semibold text-slate-800 outline-none focus:border-indigo-500 focus:bg-white"
        >
          {DEFAULT_WHATSAPP_TEMPLATES.map((tpl) => (
            <option key={tpl.id} value={tpl.id}>
              {tpl.name}
            </option>
          ))}
        </select>
      </div>

      {/* Dynamic Variable Pills */}
      <div>
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Insert Variables
          </span>
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-indigo-600">
            <Sparkles size={11} />
            Auto-fills per customer
          </span>
        </div>

        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {TEMPLATE_VARIABLES.map((v) => (
            <button
              key={v.key}
              type="button"
              onClick={() => handleInsertVariable(v.key)}
              className="rounded-lg border border-indigo-200/80 bg-indigo-50/70 px-2 py-1 text-[11px] font-semibold text-indigo-700 transition hover:bg-indigo-100 active:scale-95"
            >
              {v.label}
            </button>
          ))}
        </div>
      </div>

      {/* Editable Message Box */}
      <div>
        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">{amritStaticT("Message Text")}</label>
        <textarea
          ref={textareaRef}
          rows={6}
          value={templateBody}
          onChange={(e) => onChangeBody(e.target.value)}
          placeholder="Type your WhatsApp message..."
          className="mt-1.5 w-full resize-y rounded-xl border border-slate-200 bg-[#faf8f5]/50 p-3 text-xs leading-5 text-slate-800 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/10"
        />
      </div>

      {/* Realistic WhatsApp Bubble Preview */}
      <div className="overflow-hidden rounded-2xl border border-emerald-200/80 bg-[#EFEAE2]">
        <div className="flex items-center justify-between bg-[#075E54] px-3.5 py-2 text-white">
          <div className="flex items-center gap-2 min-w-0">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/20">
              <User size={13} />
            </span>
            <span className="truncate text-xs font-bold">
              {previewCustomer?.name || "Sample Customer"}
            </span>
          </div>
          <span className="text-[10px] font-medium text-emerald-100">
            Live Preview
          </span>
        </div>

        <div className="p-3.5">
          <div className="ml-auto max-w-[92%] rounded-2xl rounded-tr-xs bg-[#E7FFDB] px-3.5 py-2.5 text-xs leading-5 text-slate-800 shadow-2xs">
            <p className="whitespace-pre-wrap break-words">
              {liveRenderedText || "Message preview will appear here..."}
            </p>
            <div className="mt-1 flex items-center justify-end gap-1 text-[10px] text-slate-500">
              <span>
                {new Date().toLocaleTimeString("en-IN", {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
              <CheckCheck size={13} className="text-sky-500" />
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
