import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { AlertCircle, CalendarDays, LoaderCircle } from "lucide-react";

import { customerService } from "../../customers/services/customerService";
import deliveryService from "../../deliveries/services/deliveryService";
import CustomerMonthlyCardSection from "../../customers/components/customer-details/tabs/CustomerMonthlyCardSection";
import CustomerPickerBar from "../components/CustomerPickerBar";

export default function MonthlyCardPage() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [searchParams, setSearchParams] = useSearchParams();

  const [customers, setCustomers] = useState([]);
  const [customersLoading, setCustomersLoading] = useState(true);
  const [customersError, setCustomersError] = useState("");

  const [selectedCustomerId, setSelectedCustomerId] = useState(
    () => searchParams.get("customerId") || ""
  );

  const [transactions, setTransactions] = useState([]);
  const [deliveriesLoading, setDeliveriesLoading] = useState(false);
  const [deliveriesError, setDeliveriesError] = useState("");
  const deliveryRequest = useRef(0);

  // Load active customers list
  const loadCustomers = useCallback(async () => {
    setCustomersLoading(true);
    setCustomersError("");

    try {
      const rows = await customerService.getAll();
      const activeCustomers = (rows || []).filter(
        (c) => c.status !== "inactive"
      );
      setCustomers(activeCustomers);

      setSelectedCustomerId((prevId) => {
        if (
          prevId &&
          activeCustomers.some((c) => String(c.id) === String(prevId))
        ) {
          return prevId;
        }
        return activeCustomers[0]?.id || "";
      });
    } catch (err) {
      setCustomersError(err?.message || "Unable to load customers.");
    } finally {
      setCustomersLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  // Sync selectedCustomerId with URL query (?customerId=...)
  const handleSelectCustomer = (customerId) => {
    setSelectedCustomerId(customerId);
    if (customerId) {
      setSearchParams({ customerId }, { replace: true });
    } else {
      setSearchParams({}, { replace: true });
    }
  };

  const selectedCustomer = useMemo(
    () =>
      customers.find((c) => String(c.id) === String(selectedCustomerId)) ||
      null,
    [customers, selectedCustomerId]
  );

  // Load deliveries for selected customer
  const loadCustomerDeliveries = useCallback(async () => {
    const request = ++deliveryRequest.current;
    if (!selectedCustomerId) {
      setTransactions([]);
      setDeliveriesLoading(false);
      return;
    }

    setDeliveriesLoading(true);
    setDeliveriesError("");

    try {
      const [deliveryRows, productRows] = await deliveryService.getMonthlyCardWorkspace(selectedCustomerId);

      const productMap = new Map(
        (productRows || []).map((p) => [p.id, p.name])
      );

      // Attach productName to each item so MonthlyCardSection displays exact product names
      const enriched = (deliveryRows || []).map((delivery) => ({
        ...delivery,
        items: (delivery.items || []).map((item) => ({
          ...item,
          productName:
            item.productName ||
            productMap.get(item.productId) ||
            "Product",
        })),
      }));

      if (request === deliveryRequest.current) setTransactions(enriched);
    } catch (err) {
      if (request !== deliveryRequest.current) return;
      setDeliveriesError(
        err?.message || "Unable to load customer monthly deliveries."
      );
    } finally {
      if (request === deliveryRequest.current) setDeliveriesLoading(false);
    }
  }, [selectedCustomerId]);

  useEffect(() => {
    loadCustomerDeliveries();
    return () => { deliveryRequest.current++; };
  }, [loadCustomerDeliveries]);

  const handleDeleteDelivery = async (deliveryId) => {
    await deliveryService.delete(deliveryId);
    await loadCustomerDeliveries();
  };

  return (
    <div className="mx-auto w-full max-w-6xl space-y-4 px-3 py-4 sm:px-6 sm:py-6 font-sans text-[#20223A]">
      {/* Searchable Customer Selector Bar */}
      <CustomerPickerBar
        customers={customers}
        selectedCustomerId={selectedCustomerId}
        onSelectCustomer={handleSelectCustomer}
        loading={customersLoading}
      />

      {customersError ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs sm:text-sm font-medium text-rose-900"
        >
          <AlertCircle size={18} className="mt-0.5 shrink-0 text-rose-600" />
          <span>{customersError}</span>
        </div>
      ) : customersLoading ? (
        <div className="flex items-center justify-center gap-2.5 rounded-[24px] border border-[#E6E4DD] bg-white p-12 text-xs sm:text-sm font-bold text-[#20223A]">
          <LoaderCircle size={18} className="animate-spin text-indigo-600" />
          <span>{amritStaticT("Loading monthly register...")}</span>
        </div>
      ) : !selectedCustomer ? (
        <div className="rounded-[24px] border border-dashed border-[#E6E4DD] bg-white px-4 py-14 text-center">
          <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-700 ring-1 ring-indigo-100">
            <CalendarDays size={24} />
          </div>
          <h3 className="mt-3 text-sm font-extrabold text-[#20223A]">{amritStaticT("No customer selected")}</h3>
          <p className="mt-1 text-xs text-slate-500">
            Select a customer above to view and manage their monthly delivery card.
          </p>
        </div>
      ) : (
        <CustomerMonthlyCardSection
          customer={selectedCustomer}
          transactions={transactions}
          loading={deliveriesLoading}
          error={deliveriesError}
          onAddDelivery={true}
          onEditDelivery={true}
          onDeleteDelivery={handleDeleteDelivery}
          onRefresh={loadCustomerDeliveries}
        />
      )}
    </div>
  );
}
