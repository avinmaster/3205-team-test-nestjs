import { ApiProperty } from '@nestjs/swagger';

export class CreateJobResponseDto {
  @ApiProperty({ example: 'b3f1c2a0-1234-4a5b-9c3d-1234567890ab' })
  jobId!: string;
}
