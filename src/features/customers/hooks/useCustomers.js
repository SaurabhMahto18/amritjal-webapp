
import { useCallback, useEffect, useState } from "react";
import { customerService } from "../services/customerService";

export function useCustomers() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [subscriptionUsage, setSubscriptionUsage] = useState(null);
  const [subscriptionLoading, setSubscriptionLoading] = useState(true);
  const [subscriptionError, setSubscriptionError] = useState("");

  // Load customers
  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await customerService.getAll();
      setCustomers(data || []);
    } catch (err) {
      setError(err.message || "Customers load nahi ho paaye.");
    } finally {
      setLoading(false);
    }
  }, []);

  // Load subscription usage
  const refreshSubscription = useCallback(async () => {
    setSubscriptionLoading(true);
    setSubscriptionError("");

    try {
      const data = await customerService.getSubscriptionUsage();
      setSubscriptionUsage(data);
    } catch (err) {
      setSubscriptionError(
        err.message || "Subscription details load nahi ho paaye."
      );
    } finally {
      setSubscriptionLoading(false);
    }
  }, []);

  // Initial loading and update listener
  useEffect(() => {
    refresh();
    refreshSubscription();

    const handleCustomersUpdated = () => {
      refresh();
      refreshSubscription();
    };

    window.addEventListener(
      "amrit-jal-customers-updated",
      handleCustomersUpdated
    );

    return () => {
      window.removeEventListener(
        "amrit-jal-customers-updated",
        handleCustomersUpdated
      );
    };
  }, [refresh, refreshSubscription]);

  // Create customer
  const createCustomer = useCallback(async (input) => {
    return await customerService.create(input);
  }, []);

  // Update customer
  const updateCustomer = useCallback(async (id, input) => {
    return await customerService.update(id, input);
  }, []);

  // Permanently delete customer
  const deleteCustomer = useCallback(async (id) => {
    const result = await customerService.delete(id);

    await refresh();
    await refreshSubscription();

    return result;
  }, [refresh, refreshSubscription]);

  // Import customers
  const importCustomers = useCallback(async (rows) => {
    const result = await customerService.importCustomers(rows);

    await refresh();
    await refreshSubscription();

    return result;
  }, [refresh, refreshSubscription]);

  // Get customer by ID
  const getCustomerById = useCallback(async (id) => {
    return await customerService.getById(id);
  }, []);

  return {
    customers,
    loading,
    error,

    subscriptionUsage,
    subscriptionLoading,
    subscriptionError,

    refresh,
    refreshSubscription,

    createCustomer,
    updateCustomer,
    deleteCustomer,
    importCustomers,
    getCustomerById,
  };
}
