import { ApiProperty } from '@nestjs/swagger';
import { JobStatus } from '../interfaces/job-status.enum';
import { Job } from '../entities/job.entity';
import { JobUrlResult } from '../entities/job-url-result.entity';

export class JobDetailDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  createdAt!: string;

  @ApiProperty({ enum: JobStatus })
  status!: JobStatus;

  @ApiProperty({ type: [JobUrlResult] })
  urls!: JobUrlResult[];

  static fromJob(job: Job): JobDetailDto {
    const dto = new JobDetailDto();
    dto.id = job.id;
    dto.createdAt = job.createdAt;
    dto.status = job.status;
    dto.urls = job.urls;
    return dto;
  }
}
