import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { v4 as uuid } from 'uuid';
import { Job } from './entities/job.entity';
import { JobStatus, UrlCheckStatus } from './interfaces/job-status.enum';
import { UrlCheckerService } from './url-checker.service';
import { runWithConcurrencyLimit } from './utils/concurrency-pool';

const DEFAULT_MAX_CONCURRENT_CHECKS_PER_JOB = 5;

@Injectable()
export class JobsService {
  private readonly logger = new Logger(JobsService.name);
  private readonly jobs = new Map<string, Job>();

  constructor(
    private readonly urlChecker: UrlCheckerService,
    private readonly config: ConfigService,
  ) {}

  create(urls: string[]): Job {
    const job = new Job(uuid(), urls);
    this.jobs.set(job.id, job);

    // Fire-and-forget: processing happens in the background, the caller only
    // needs the jobId. Errors are caught inside so this never produces an
    // unhandled rejection.
    void this.process(job);

    return job;
  }

  findAll(): Job[] {
    return [...this.jobs.values()].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  }

  findOne(id: string): Job {
    const job = this.jobs.get(id);
    if (!job) {
      throw new NotFoundException(`Job ${id} not found`);
    }
    return job;
  }

  cancel(id: string): Job {
    const job = this.findOne(id);

    if (job.status === JobStatus.PENDING || job.status === JobStatus.IN_PROGRESS) {
      job.cancelRequested = true;
      for (const urlResult of job.urls) {
        if (urlResult.status === UrlCheckStatus.PENDING) {
          urlResult.status = UrlCheckStatus.CANCELLED;
        }
      }
      if (job.urls.every((u) => u.status !== UrlCheckStatus.IN_PROGRESS)) {
        job.status = JobStatus.CANCELLED;
      }
    }

    return job;
  }

  private async process(job: Job): Promise<void> {
    if (job.cancelRequested) {
      this.finalizeStatus(job);
      return;
    }
    job.status = JobStatus.IN_PROGRESS;
    const concurrency = Number(
      this.config.get('MAX_CONCURRENT_CHECKS_PER_JOB') ?? DEFAULT_MAX_CONCURRENT_CHECKS_PER_JOB,
    );

    try {
      await runWithConcurrencyLimit(
        job.urls,
        concurrency,
        async (urlResult) => {
          urlResult.status = UrlCheckStatus.IN_PROGRESS;
          urlResult.startedAt = new Date().toISOString();

          const outcome = await this.urlChecker.check(urlResult.url);

          urlResult.finishedAt = new Date().toISOString();
          urlResult.durationMs =
            new Date(urlResult.finishedAt).getTime() - new Date(urlResult.startedAt).getTime();
          urlResult.httpStatus = outcome.httpStatus;
          urlResult.errorMessage = outcome.errorMessage;
          urlResult.status = outcome.errorMessage ? UrlCheckStatus.ERROR : UrlCheckStatus.SUCCESS;
        },
        () => job.cancelRequested,
      );
    } catch (error) {
      this.logger.error(`Unexpected failure processing job ${job.id}`, error as Error);
    }

    this.finalizeStatus(job);
  }

  private finalizeStatus(job: Job): void {
    if (job.cancelRequested) {
      job.status = JobStatus.CANCELLED;
      return;
    }

    const allFailed = job.urls.every((u) => u.status === UrlCheckStatus.ERROR);
    job.status = allFailed && job.urls.length > 0 ? JobStatus.FAILED : JobStatus.COMPLETED;
  }
}
