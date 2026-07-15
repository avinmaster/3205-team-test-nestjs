import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface UrlCheckOutcome {
  httpStatus: number | null;
  errorMessage: string | null;
}

const DEFAULT_MIN_DELAY_MS = 0;
const DEFAULT_MAX_DELAY_MS = 10_000;
const DEFAULT_TIMEOUT_MS = 10_000;

/**
 * Performs the actual HTTP HEAD check for a single URL, including the artificial
 * random delay required by the spec. Isolated behind an injectable service so
 * business logic (JobsService) can be unit tested without making real network calls
 * or waiting out real delays.
 */
@Injectable()
export class UrlCheckerService {
  private readonly logger = new Logger(UrlCheckerService.name);

  constructor(private readonly config: ConfigService) {}

  async check(url: string): Promise<UrlCheckOutcome> {
    await this.artificialDelay();

    const timeoutMs = Number(this.config.get('URL_CHECK_TIMEOUT_MS') ?? DEFAULT_TIMEOUT_MS);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, { method: 'HEAD', signal: controller.signal });
      return { httpStatus: response.status, errorMessage: null };
    } catch (error) {
      this.logger.debug(`HEAD ${url} failed: ${(error as Error).message}`);
      return { httpStatus: null, errorMessage: this.toErrorMessage(error) };
    } finally {
      clearTimeout(timeout);
    }
  }

  private async artificialDelay(): Promise<void> {
    const min = Number(this.config.get('URL_CHECK_MIN_DELAY_MS') ?? DEFAULT_MIN_DELAY_MS);
    const max = Number(this.config.get('URL_CHECK_MAX_DELAY_MS') ?? DEFAULT_MAX_DELAY_MS);
    const delayMs = min + Math.random() * Math.max(0, max - min);
    await new Promise((resolve) => setTimeout(resolve, delayMs));
  }

  private toErrorMessage(error: unknown): string {
    if (error instanceof Error) {
      return error.name === 'AbortError' ? 'Request timed out' : error.message;
    }
    return 'Unknown error';
  }
}
