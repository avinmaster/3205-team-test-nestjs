import { ApiProperty } from '@nestjs/swagger';
import { UrlCheckStatus } from '../interfaces/job-status.enum';

export class JobUrlResult {
  @ApiProperty({ example: 'https://example.com' })
  url: string;

  @ApiProperty({ enum: UrlCheckStatus, example: UrlCheckStatus.PENDING })
  status: UrlCheckStatus;

  @ApiProperty({ example: 200, required: false, nullable: true })
  httpStatus: number | null = null;

  @ApiProperty({ example: null, required: false, nullable: true })
  errorMessage: string | null = null;

  @ApiProperty({ required: false, nullable: true })
  startedAt: string | null = null;

  @ApiProperty({ required: false, nullable: true })
  finishedAt: string | null = null;

  @ApiProperty({ required: false, nullable: true })
  durationMs: number | null = null;

  constructor(url: string) {
    this.url = url;
    this.status = UrlCheckStatus.PENDING;
  }
}
