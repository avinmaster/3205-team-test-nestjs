import { Test, TestingModule } from '@nestjs/testing';
import { JobsController } from './jobs.controller';
import { JobsService } from './jobs.service';
import { Job } from './entities/job.entity';
import { JobStatus } from './interfaces/job-status.enum';

describe('JobsController', () => {
  let controller: JobsController;
  let service: jest.Mocked<JobsService>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [JobsController],
      providers: [
        {
          provide: JobsService,
          useValue: {
            create: jest.fn(),
            findAll: jest.fn(),
            findOne: jest.fn(),
            cancel: jest.fn(),
          },
        },
      ],
    }).compile();

    controller = module.get(JobsController);
    service = module.get(JobsService);
  });

  it('create() delegates to the service and returns only the jobId', () => {
    const job = new Job('job-1', ['https://example.com']);
    service.create.mockReturnValue(job);

    const result = controller.create({ urls: ['https://example.com'] });

    expect(service.create).toHaveBeenCalledWith(['https://example.com']);
    expect(result).toEqual({ jobId: 'job-1' });
  });

  it('findAll() maps jobs to summaries', () => {
    const job = new Job('job-1', ['https://example.com']);
    service.findAll.mockReturnValue([job]);

    const result = controller.findAll();

    expect(result).toEqual([
      expect.objectContaining({ id: 'job-1', status: JobStatus.PENDING, totalUrls: 1 }),
    ]);
  });

  it('findOne() maps a job to its full detail', () => {
    const job = new Job('job-1', ['https://example.com']);
    service.findOne.mockReturnValue(job);

    const result = controller.findOne('job-1');

    expect(service.findOne).toHaveBeenCalledWith('job-1');
    expect(result.id).toBe('job-1');
    expect(result.urls).toHaveLength(1);
  });

  it('cancel() delegates to the service and returns the updated detail', () => {
    const job = new Job('job-1', ['https://example.com']);
    job.status = JobStatus.CANCELLED;
    service.cancel.mockReturnValue(job);

    const result = controller.cancel('job-1');

    expect(service.cancel).toHaveBeenCalledWith('job-1');
    expect(result.status).toBe(JobStatus.CANCELLED);
  });
});
