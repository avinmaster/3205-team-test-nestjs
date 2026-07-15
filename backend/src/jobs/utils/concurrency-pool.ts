/**
 * Runs `worker` over every item in `items`, allowing at most `limit` invocations
 * to be in flight at once. A `shouldSkip` check runs immediately before each item
 * starts, so items can be abandoned (e.g. after cancellation) without ever starting.
 */
export async function runWithConcurrencyLimit<T>(
  items: T[],
  limit: number,
  worker: (item: T, index: number) => Promise<void>,
  shouldSkip: (item: T, index: number) => boolean = () => false,
): Promise<void> {
  let cursor = 0;

  async function runNext(): Promise<void> {
    const index = cursor++;
    if (index >= items.length) {
      return;
    }
    const item = items[index];
    if (!shouldSkip(item, index)) {
      await worker(item, index);
    }
    await runNext();
  }

  const workers = Array.from({ length: Math.min(limit, items.length) }, () => runNext());
  await Promise.all(workers);
}
