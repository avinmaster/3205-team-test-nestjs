import { ApiProperty } from '@nestjs/swagger';
import { JobStatus } from '../interfaces/job-status.enum';
import { JobUrlResult } from './job-url-result.entity';

export class Job {
  @ApiProperty({ example: 'b3f1c2a0-1234-4a5b-9c3d-1234567890ab' })
  id: string;

  @ApiProperty()
  createdAt: string;

  @ApiProperty({ enum: JobStatus, example: JobStatus.PENDING })
  status: JobStatus;

  @ApiProperty({ type: [JobUrlResult] })
  urls: JobUrlResult[];

  /** Internal flag: true once cancellation has been requested for this job. Not exposed via the API. */
  cancelRequested = false;

  constructor(id: string, urls: string[]) {
    this.id = id;
    this.createdAt = new Date().toISOString();
    this.status = JobStatus.PENDING;
    this.urls = urls.map((url) => new JobUrlResult(url));
  }
}
