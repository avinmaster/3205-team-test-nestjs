import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Post } from '@nestjs/common';
import { ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { JobsService } from './jobs.service';
import { CreateJobDto } from './dto/create-job.dto';
import { CreateJobResponseDto } from './dto/create-job-response.dto';
import { JobSummaryDto } from './dto/job-summary.dto';
import { JobDetailDto } from './dto/job-detail.dto';

@ApiTags('jobs')
@Controller('jobs')
export class JobsController {
  constructor(private readonly jobsService: JobsService) {}

  @Post()
  @ApiOperation({
    summary: 'Create a new URL-checking job and start processing it in the background',
  })
  @ApiResponse({ status: 201, description: 'Job created', type: CreateJobResponseDto })
  @ApiResponse({ status: 400, description: 'Invalid payload (empty list or invalid URL)' })
  create(@Body() dto: CreateJobDto): CreateJobResponseDto {
    const job = this.jobsService.create(dto.urls);
    return { jobId: job.id };
  }

  @Get()
  @ApiOperation({ summary: 'List all jobs, most recent first' })
  @ApiResponse({ status: 200, description: 'List of jobs', type: [JobSummaryDto] })
  findAll(): JobSummaryDto[] {
    return this.jobsService.findAll().map(JobSummaryDto.fromJob);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get full detail of a job, including per-URL results' })
  @ApiParam({ name: 'id', description: 'Job id' })
  @ApiResponse({ status: 200, description: 'Job detail', type: JobDetailDto })
  @ApiResponse({ status: 404, description: 'Job not found' })
  findOne(@Param('id') id: string): JobDetailDto {
    return JobDetailDto.fromJob(this.jobsService.findOne(id));
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Cancel a job; URLs not yet started are marked cancelled' })
  @ApiParam({ name: 'id', description: 'Job id' })
  @ApiResponse({
    status: 200,
    description: 'Job cancelled (or already in a terminal state)',
    type: JobDetailDto,
  })
  @ApiResponse({ status: 404, description: 'Job not found' })
  cancel(@Param('id') id: string): JobDetailDto {
    return JobDetailDto.fromJob(this.jobsService.cancel(id));
  }
}
