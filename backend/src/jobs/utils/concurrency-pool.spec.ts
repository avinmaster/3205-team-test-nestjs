import { runWithConcurrencyLimit } from './concurrency-pool';

describe('runWithConcurrencyLimit', () => {
  it('processes every item exactly once', async () => {
    const items = Array.from({ length: 10 }, (_, i) => i);
    const processed: number[] = [];

    await runWithConcurrencyLimit(items, 3, async (item) => {
      processed.push(item);
    });

    expect(processed.sort((a, b) => a - b)).toEqual(items);
  });

  it('never exceeds the concurrency limit', async () => {
    const items = Array.from({ length: 20 }, (_, i) => i);
    let inFlight = 0;
    let maxObserved = 0;

    await runWithConcurrencyLimit(items, 4, async () => {
      inFlight++;
      maxObserved = Math.max(maxObserved, inFlight);
      await new Promise((resolve) => setTimeout(resolve, 5));
      inFlight--;
    });

    expect(maxObserved).toBeLessThanOrEqual(4);
  });

  it('skips items for which shouldSkip returns true, without invoking the worker', async () => {
    const items = [1, 2, 3, 4, 5];
    const processed: number[] = [];

    await runWithConcurrencyLimit(
      items,
      2,
      async (item) => {
        processed.push(item);
      },
      (item) => item % 2 === 0,
    );

    expect(processed.sort((a, b) => a - b)).toEqual([1, 3, 5]);
  });

  it('resolves immediately for an empty item list', async () => {
    const worker = jest.fn();
    await runWithConcurrencyLimit([], 5, worker);
    expect(worker).not.toHaveBeenCalled();
  });
});
