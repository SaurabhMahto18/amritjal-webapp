// Fetch the complete RLS-scoped dataset, not only the default PostgREST row cap.
// Every caller must supply a stable unique order and include the row id.
export async function readCompletePages(makeQuery, pageSize = 500) {
  const rows = [];
  const ids = new Set();
  let total = null;
  while (total === null || rows.length < total) {
    const offset = rows.length;
    const { data, count, error } = await makeQuery(offset === 0 ? { count: "exact" } : {})
      .range(offset, offset + pageSize - 1);
    if (error) throw error;
    if (offset === 0) {
      if (!Number.isSafeInteger(count) || count < 0) {
        throw new Error("Unable to verify complete delivery records. Please retry.");
      }
      total = count;
    }
    const page = data || [];
    if (!page.length && rows.length < total) {
      throw new Error("Delivery records changed during loading. Please retry.");
    }
    for (const row of page) {
      if (row.id == null || ids.has(row.id)) {
        throw new Error("Delivery records changed during loading. Please retry.");
      }
      ids.add(row.id);
      rows.push(row);
    }
    if (rows.length > total) {
      throw new Error("Delivery records changed during loading. Please retry.");
    }
  }
  return rows;
}

// Keep URLs bounded and avoid an unbounded number of simultaneous requests.
export async function readIdBatches(ids, readBatch, batchSize = 100, concurrency = 4) {
  const batches = [];
  for (let index = 0; index < ids.length; index += batchSize) batches.push(ids.slice(index, index + batchSize));
  const results = [];
  for (let index = 0; index < batches.length; index += concurrency) {
    results.push(...await Promise.all(batches.slice(index, index + concurrency).map(readBatch)));
  }
  return results.flat();
}
