// Lock synchronously before awaiting the feature's canonical mutation.
export async function runQuickActionMutation({ lock, save, setSaving, onSaved, onClose }) {
  if (lock.current) return false;
  lock.current = true;
  setSaving(true);
  let result;
  try {
    result = await save();
  } catch (error) {
    lock.current = false;
    setSaving(false);
    throw error;
  }

  // A successful write is not a failed write if the dashboard refresh fails.
  lock.current = false;
  setSaving(false);
  onClose?.();
  try {
    Promise.resolve(onSaved?.(result)).catch(() => {});
  } catch {
    // The saved record remains valid; refresh is best-effort.
  }
  return true;
}
