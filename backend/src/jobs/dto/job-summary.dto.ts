import { ApiProperty } from '@nestjs/swagger';
import { JobStatus } from '../interfaces/job-status.enum';
import { Job } from '../entities/job.entity';
import { UrlCheckStatus } from '../interfaces/job-status.enum';

export class JobSummaryDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  createdAt!: string;

  @ApiProperty({ enum: JobStatus })
  status!: JobStatus;

  @ApiProperty({ description: 'Total number of URLs in the job' })
  totalUrls!: number;

  @ApiProperty({ description: 'Number of URLs successfully checked' })
  successCount!: number;

  @ApiProperty({ description: 'Number of URLs that finished with an error' })
  errorCount!: number;

  static fromJob(job: Job): JobSummaryDto {
    const dto = new JobSummaryDto();
    dto.id = job.id;
    dto.createdAt = job.createdAt;
    dto.status = job.status;
    dto.totalUrls = job.urls.length;
    dto.successCount = job.urls.filter((u) => u.status === UrlCheckStatus.SUCCESS).length;
    dto.errorCount = job.urls.filter((u) => u.status === UrlCheckStatus.ERROR).length;
    return dto;
  }
}
