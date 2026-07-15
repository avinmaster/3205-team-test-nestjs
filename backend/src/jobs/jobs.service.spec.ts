import { NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JobsService } from './jobs.service';
import { UrlCheckerService } from './url-checker.service';
import { JobStatus, UrlCheckStatus } from './interfaces/job-status.enum';

async function waitUntil(
  predicate: () => boolean,
  timeoutMs = 2000,
  intervalMs = 5,
): Promise<void> {
  const start = Date.now();
  while (!predicate()) {
    if (Date.now() - start > timeoutMs) {
      throw new Error('waitUntil timed out');
    }
    await new Promise((resolve) => setTimeout(resolve, intervalMs));
  }
}

function createConfigServiceMock(overrides: Record<string, unknown> = {}): ConfigService {
  return { get: (key: string) => overrides[key] } as unknown as ConfigService;
}

describe('JobsService', () => {
  let urlChecker: jest.Mocked<UrlCheckerService>;

  function createService(config: Record<string, unknown> = {}): JobsService {
    urlChecker = { check: jest.fn() } as unknown as jest.Mocked<UrlCheckerService>;
    return new JobsService(urlChecker, createConfigServiceMock(config));
  }

  it('creates a job with a unique id and starts it in the background', () => {
    const service = createService();
    urlChecker.check.mockResolvedValue({ httpStatus: 200, errorMessage: null });

    const job = service.create(['https://example.com']);

    expect(job.id).toBeDefined();
    expect(job.urls).toHaveLength(1);
    expect(service.findOne(job.id)).toBe(job);
  });

  it('marks all URLs successful and the job completed when every check succeeds', async () => {
    const service = createService();
    urlChecker.check.mockResolvedValue({ httpStatus: 200, errorMessage: null });

    const job = service.create(['https://a.com', 'https://b.com']);
    await waitUntil(() => job.status === JobStatus.COMPLETED);

    expect(job.urls.every((u) => u.status === UrlCheckStatus.SUCCESS)).toBe(true);
    expect(job.urls.every((u) => u.httpStatus === 200)).toBe(true);
    expect(job.urls.every((u) => typeof u.durationMs === 'number')).toBe(true);
  });

  it('marks the job failed when every URL check errors', async () => {
    const service = createService();
    urlChecker.check.mockResolvedValue({ httpStatus: null, errorMessage: 'ECONNREFUSED' });

    const job = service.create(['https://a.com', 'https://b.com']);
    await waitUntil(() => job.status === JobStatus.FAILED);

    expect(job.urls.every((u) => u.status === UrlCheckStatus.ERROR)).toBe(true);
  });

  it('marks the job completed (not failed) when only some URLs error', async () => {
    const service = createService();
    urlChecker.check
      .mockResolvedValueOnce({ httpStatus: 200, errorMessage: null })
      .mockResolvedValueOnce({ httpStatus: null, errorMessage: 'timeout' });

    const job = service.create(['https://a.com', 'https://b.com']);
    await waitUntil(() => job.status === JobStatus.COMPLETED);

    const statuses = job.urls.map((u) => u.status).sort();
    expect(statuses).toEqual([UrlCheckStatus.ERROR, UrlCheckStatus.SUCCESS].sort());
  });

  it('never runs more concurrent checks than MAX_CONCURRENT_CHECKS_PER_JOB', async () => {
    const service = createService({ MAX_CONCURRENT_CHECKS_PER_JOB: 2 });
    let inFlight = 0;
    let maxObserved = 0;
    urlChecker.check.mockImplementation(async () => {
      inFlight++;
      maxObserved = Math.max(maxObserved, inFlight);
      await new Promise((resolve) => setTimeout(resolve, 10));
      inFlight--;
      return { httpStatus: 200, errorMessage: null };
    });

    const job = service.create(['a', 'b', 'c', 'd', 'e'].map((s) => `https://${s}.com`));
    await waitUntil(() => job.status === JobStatus.COMPLETED);

    expect(maxObserved).toBeLessThanOrEqual(2);
  });

  it('throws NotFoundException for an unknown job id', () => {
    const service = createService();
    expect(() => service.findOne('does-not-exist')).toThrow(NotFoundException);
  });

  it('returns jobs from findAll with the most recently created first', () => {
    const service = createService();
    urlChecker.check.mockResolvedValue({ httpStatus: 200, errorMessage: null });

    const first = service.create(['https://a.com']);
    const second = service.create(['https://b.com']);

    expect(service.findAll().map((j) => j.id)).toEqual([second.id, first.id]);
  });

  describe('cancel', () => {
    it('marks not-yet-started URLs as cancelled and stops the job', async () => {
      const service = createService({ MAX_CONCURRENT_CHECKS_PER_JOB: 1 });
      let resolveFirstCheck: (() => void) | undefined;
      urlChecker.check.mockImplementation(
        () =>
          new Promise((resolve) => {
            resolveFirstCheck = () => resolve({ httpStatus: 200, errorMessage: null });
          }),
      );

      const job = service.create(['https://a.com', 'https://b.com', 'https://c.com']);
      await waitUntil(() => job.urls[0].status === UrlCheckStatus.IN_PROGRESS);

      const cancelled = service.cancel(job.id);

      expect(cancelled.urls[1].status).toBe(UrlCheckStatus.CANCELLED);
      expect(cancelled.urls[2].status).toBe(UrlCheckStatus.CANCELLED);
      expect(cancelled.urls[0].status).toBe(UrlCheckStatus.IN_PROGRESS);

      resolveFirstCheck?.();
      await waitUntil(() => job.status === JobStatus.CANCELLED);
      expect(job.urls[0].status).toBe(UrlCheckStatus.SUCCESS);
    });

    it('is idempotent when called on an already-terminal job', async () => {
      const service = createService();
      urlChecker.check.mockResolvedValue({ httpStatus: 200, errorMessage: null });

      const job = service.create(['https://a.com']);
      await waitUntil(() => job.status === JobStatus.COMPLETED);

      const result = service.cancel(job.id);
      expect(result.status).toBe(JobStatus.COMPLETED);
    });

    it('throws NotFoundException when cancelling an unknown job', () => {
      const service = createService();
      expect(() => service.cancel('does-not-exist')).toThrow(NotFoundException);
    });
  });
});
