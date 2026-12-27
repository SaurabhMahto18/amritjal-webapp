import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  Droplets,
  LoaderCircle,
  RefreshCw,
  UserPlus,
  Users,
  X,
} from "lucide-react";

import deliveryService from "../services/deliveryService";
import DeliveryForm from "../components/DeliveryForm";

export default function DeliveryCreatePage() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const navigate = useNavigate();

  const [customers, setCustomers] = useState([]);
  const [loadingCustomers, setLoadingCustomers] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const loadCustomers = useCallback(async () => {
    setLoadingCustomers(true);
    setError("");

    try {
      const result = await deliveryService.getCustomers();
      setCustomers(Array.isArray(result) ? result : []);
    } catch (err) {
      setError(err?.message || "Unable to load customers.");
    } finally {
      setLoadingCustomers(false);
    }
  }, []);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  const handleSubmit = async (formData) => {
    if (saving) return;

    setError("");
    setSaving(true);

    try {
      const customerId = formData.customer_id;
      const date = formData.delivery_date;
      const quantity = Number(formData.jar_quantity);
      const rate = Number(formData.jar_rate);
      const notes = formData.notes || "";

      if (!customerId) {
        setError("Please select a customer.");
        return;
      }

      if (!date) {
        setError("Please select a delivery date.");
        return;
      }

      if (!Number.isInteger(quantity) || quantity < 1) {
        setError("Enter a whole jar quantity greater than zero.");
        return;
      }

      if (!Number.isFinite(rate) || rate < 0) {
        setError("Enter a valid rate per jar.");
        return;
      }

      await deliveryService.create({
        customerId,
        date,
        quantity,
        rate,
        notes,
      });

      navigate("/deliveries", {
        state: { success: "Delivery saved successfully." },
      });
    } catch (err) {
      setError(err?.message || "Unable to save delivery.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="min-h-[100dvh] bg-[#FAF9F5] text-[#20223A]">
      <div className="mx-auto w-full max-w-3xl px-3 py-3 sm:px-6 sm:py-6 lg:px-8">
        {/* Compact Top Navigation Bar */}
        <div className="mb-3 flex items-center justify-between gap-2 sm:mb-5">
          <button
            type="button"
            onClick={() => navigate("/deliveries")}
            className="inline-flex h-9 items-center gap-2 rounded-xl border border-[#E6E3DC] bg-white px-3 text-xs font-semibold text-[#20223A] shadow-2xs transition hover:bg-[#FAF9F5] sm:h-10 sm:px-3.5 sm:text-sm"
          >
            <ArrowLeft size={16} className="text-[#4F46E5]" />
            <span>Back to Deliveries</span>
          </button>

          {!loadingCustomers && customers.length > 0 && (
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6E3DC] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 sm:text-xs">
              <Users size={13} className="text-[#4F46E5]" />
              {customers.length}{" " + amritStaticT("Active")}</span>
          )}
        </div>

        {/* Error Alert */}
        {error && (
          <div
            role="alert"
            className="mb-3 flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700 sm:mb-5 sm:p-4 sm:text-sm"
          >
            <AlertCircle size={17} className="mt-0.5 shrink-0" />
            <span className="min-w-0 flex-1 break-words">{error}</span>
            <button
              type="button"
              onClick={() => setError("")}
              aria-label={amritStaticT("Dismiss error")}
              className="shrink-0 rounded-lg p-1 text-red-700 hover:bg-red-100"
            >
              <X size={15} />
            </button>
          </div>
        )}

        {/* Main Form Card */}
        <section className="overflow-hidden rounded-2xl border border-[#E6E3DC] bg-white shadow-2xs">
          {/* Executive Card Banner */}
          <div className="flex items-center justify-between gap-3 bg-[#20223A] px-4 py-3.5 text-white sm:px-6 sm:py-4">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#4F46E5] text-white shadow-xs sm:size-10">
                <Droplets size={19} />
              </div>
              <div className="min-w-0">
                <h2 className="truncate text-sm font-bold tracking-tight text-white sm:text-base">{amritStaticT("Record New Delivery")}</h2>
                <p className="truncate text-[11px] text-indigo-200 sm:text-xs">
                  Select customer, jar quantity, and per-jar rate
                </p>
              </div>
            </div>
          </div>

          {/* Card Body */}
          <div className="p-3.5 sm:p-6">
            {loadingCustomers ? (
              <div
                role="status"
                className="flex min-h-36 flex-col items-center justify-center gap-2.5 py-10 text-xs font-medium text-slate-500 sm:min-h-48 sm:text-sm"
              >
                <LoaderCircle
                  size={24}
                  className="animate-spin text-[#4F46E5]"
                />
                <span>{amritStaticT("Loading active customers...")}</span>
              </div>
            ) : customers.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#E6E3DC] bg-[#FAF9F5]/60 px-4 py-8 text-center sm:py-10">
                <div className="mb-3 flex size-12 items-center justify-center rounded-2xl bg-indigo-50 text-[#4F46E5]">
                  <Users size={24} />
                </div>
                <h3 className="text-sm font-bold text-[#20223A] sm:text-base">{amritStaticT("No active customers found")}</h3>
                <p className="mt-1 max-w-sm text-xs leading-relaxed text-slate-500 sm:text-sm">
                  Add a customer first before recording a water jar delivery.
                </p>

                <div className="mt-4 flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
                  <button
                    type="button"
                    onClick={() => navigate("/customers/new")}
                    className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-[#4F46E5] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#4338CA] sm:text-sm"
                  >
                    <UserPlus size={15} />{amritStaticT("Add Customer")}</button>
                  <button
                    type="button"
                    onClick={loadCustomers}
                    disabled={loadingCustomers}
                    className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-[#E6E3DC] bg-white px-4 py-2 text-xs font-semibold text-[#20223A] transition hover:bg-[#FAF9F5] disabled:opacity-60 sm:text-sm"
                  >
                    <RefreshCw size={14} />{amritStaticT("Retry")}</button>
                </div>
              </div>
            ) : (
              <div className="delivery-form-theme">
                <DeliveryForm
                  customers={customers}
                  onSubmit={handleSubmit}
                  onCancel={() => navigate("/deliveries")}
                  submitLabel={saving ? "Saving Delivery..." : "Save Delivery"}
                />
              </div>
            )}
          </div>
        </section>

        <p className="mt-3 px-1 text-center text-[11px] text-slate-400 sm:mt-4 sm:text-xs">
          Customer jar balance and ledger will update automatically after saving.
        </p>
      </div>

      {/* Scoped responsive & Warm Ivory/Indigo theme polish for DeliveryForm */}
      <style>{`
        .delivery-form-theme {
          min-width: 0;
        }
        .delivery-form-theme input,
        .delivery-form-theme select,
        .delivery-form-theme textarea {
          max-width: 100%;
          border-color: #E6E3DC;
          border-radius: 0.75rem;
          color: #20223A;
        }
        .delivery-form-theme input:focus,
        .delivery-form-theme select:focus,
        .delivery-form-theme textarea:focus {
          border-color: #4F46E5;
          box-shadow: 0 0 0 4px rgba(79, 70, 229, 0.1);
        }
        .delivery-form-theme button {
          touch-action: manipulation;
        }
        .delivery-form-theme button[type="submit"] {
          background-color: #4F46E5;
          border-radius: 0.75rem;
        }
        .delivery-form-theme button[type="submit"]:hover:not(:disabled) {
          background-color: #4338CA;
        }
        @media (max-width: 639px) {
          .delivery-form-theme {
            font-size: 13px;
          }
          .delivery-form-theme input,
          .delivery-form-theme select,
          .delivery-form-theme textarea {
            min-height: 40px;
            font-size: 14px;
          }
          .delivery-form-theme textarea {
            min-height: 76px;
          }
          .delivery-form-theme button {
            min-height: 40px;
          }
        }
      `}</style>
    </main>
  );
}
