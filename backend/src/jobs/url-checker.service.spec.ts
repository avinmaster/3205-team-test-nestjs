import { ConfigService } from '@nestjs/config';
import { UrlCheckerService } from './url-checker.service';

function createConfigServiceMock(overrides: Record<string, unknown>): ConfigService {
  return { get: (key: string) => overrides[key] } as unknown as ConfigService;
}

describe('UrlCheckerService', () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it('returns the HTTP status on a successful HEAD request', async () => {
    global.fetch = jest.fn().mockResolvedValue({ status: 204 }) as unknown as typeof fetch;
    const service = new UrlCheckerService(
      createConfigServiceMock({ URL_CHECK_MIN_DELAY_MS: 0, URL_CHECK_MAX_DELAY_MS: 0 }),
    );

    const result = await service.check('https://example.com');

    expect(result).toEqual({ httpStatus: 204, errorMessage: null });
    expect(global.fetch).toHaveBeenCalledWith(
      'https://example.com',
      expect.objectContaining({ method: 'HEAD' }),
    );
  });

  it('returns an error message when the request rejects', async () => {
    global.fetch = jest
      .fn()
      .mockRejectedValue(new Error('getaddrinfo ENOTFOUND')) as unknown as typeof fetch;
    const service = new UrlCheckerService(
      createConfigServiceMock({ URL_CHECK_MIN_DELAY_MS: 0, URL_CHECK_MAX_DELAY_MS: 0 }),
    );

    const result = await service.check('https://does-not-resolve.invalid');

    expect(result.httpStatus).toBeNull();
    expect(result.errorMessage).toContain('ENOTFOUND');
  });

  it('waits at least the configured minimum delay before resolving', async () => {
    global.fetch = jest.fn().mockResolvedValue({ status: 200 }) as unknown as typeof fetch;
    const service = new UrlCheckerService(
      createConfigServiceMock({ URL_CHECK_MIN_DELAY_MS: 20, URL_CHECK_MAX_DELAY_MS: 20 }),
    );

    const start = Date.now();
    await service.check('https://example.com');
    expect(Date.now() - start).toBeGreaterThanOrEqual(15);
  });
});
