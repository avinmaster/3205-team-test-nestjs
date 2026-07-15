import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import * as http from 'http';
import { AddressInfo } from 'net';
import { AppModule } from '../src/app.module';

async function waitUntil(
  predicate: () => Promise<boolean>,
  timeoutMs = 5000,
  intervalMs = 50,
): Promise<void> {
  const start = Date.now();
  while (!(await predicate())) {
    if (Date.now() - start > timeoutMs) {
      throw new Error('waitUntil timed out');
    }
    await new Promise((resolve) => setTimeout(resolve, intervalMs));
  }
}

describe('Jobs (e2e)', () => {
  let app: INestApplication;
  let httpServer: http.Server;
  let closedPort: number;
  let baseUrl: string;

  beforeAll(async () => {
    process.env.URL_CHECK_MIN_DELAY_MS = '0';
    process.env.URL_CHECK_MAX_DELAY_MS = '30';
    process.env.URL_CHECK_TIMEOUT_MS = '2000';
    process.env.MAX_CONCURRENT_CHECKS_PER_JOB = '5';

    // Local fixture server so tests never depend on real external hosts.
    httpServer = http.createServer((req, res) => {
      if (req.url === '/ok') {
        res.writeHead(200);
        res.end();
      } else if (req.url === '/notfound') {
        res.writeHead(404);
        res.end();
      } else {
        res.writeHead(200);
        res.end();
      }
    });
    await new Promise<void>((resolve) => httpServer.listen(0, resolve));
    const address = httpServer.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${address.port}`;

    // A port nothing listens on, to deterministically trigger a connection error.
    const probe = http.createServer();
    await new Promise<void>((resolve) => probe.listen(0, resolve));
    closedPort = (probe.address() as AddressInfo).port;
    await new Promise<void>((resolve) => probe.close(() => resolve()));

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
    );
    await app.init();
  });

  afterAll(async () => {
    await app.close();
    await new Promise<void>((resolve) => httpServer.close(() => resolve()));
  });

  it('POST /api/jobs rejects an empty URL list', async () => {
    await request(app.getHttpServer()).post('/api/jobs').send({ urls: [] }).expect(400);
  });

  it('POST /api/jobs rejects invalid URLs', async () => {
    await request(app.getHttpServer())
      .post('/api/jobs')
      .send({ urls: ['not-a-url'] })
      .expect(400);
  });

  it('processes a job end-to-end: create, poll to completion, inspect results', async () => {
    const createRes = await request(app.getHttpServer())
      .post('/api/jobs')
      .send({ urls: [`${baseUrl}/ok`, `${baseUrl}/notfound`, `http://127.0.0.1:${closedPort}`] })
      .expect(201);

    const { jobId } = createRes.body;
    expect(jobId).toBeDefined();

    let detail: request.Response;
    await waitUntil(async () => {
      detail = await request(app.getHttpServer()).get(`/api/jobs/${jobId}`).expect(200);
      return detail.body.status !== 'pending' && detail.body.status !== 'in_progress';
    });

    expect(detail!.body.status).toBe('completed');
    const byUrl = Object.fromEntries(detail!.body.urls.map((u: any) => [u.url, u]));

    expect(byUrl[`${baseUrl}/ok`]).toMatchObject({ status: 'success', httpStatus: 200 });
    expect(byUrl[`${baseUrl}/notfound`]).toMatchObject({ status: 'success', httpStatus: 404 });
    expect(byUrl[`http://127.0.0.1:${closedPort}`].status).toBe('error');
    expect(byUrl[`http://127.0.0.1:${closedPort}`].errorMessage).toBeTruthy();

    const listRes = await request(app.getHttpServer()).get('/api/jobs').expect(200);
    const summary = listRes.body.find((j: any) => j.id === jobId);
    expect(summary).toMatchObject({
      id: jobId,
      status: 'completed',
      totalUrls: 3,
      successCount: 2,
      errorCount: 1,
    });
  });

  it('marks a job failed when every URL errors', async () => {
    const createRes = await request(app.getHttpServer())
      .post('/api/jobs')
      .send({ urls: [`http://127.0.0.1:${closedPort}`] })
      .expect(201);

    const { jobId } = createRes.body;
    let detail: request.Response;
    await waitUntil(async () => {
      detail = await request(app.getHttpServer()).get(`/api/jobs/${jobId}`).expect(200);
      return detail.body.status !== 'pending' && detail.body.status !== 'in_progress';
    });

    expect(detail!.body.status).toBe('failed');
  });

  it('DELETE /api/jobs/:id cancels URLs that have not started yet', async () => {
    const createRes = await request(app.getHttpServer())
      .post('/api/jobs')
      .send({ urls: Array.from({ length: 10 }, () => `${baseUrl}/ok`) })
      .expect(201);
    const { jobId } = createRes.body;

    const cancelRes = await request(app.getHttpServer()).delete(`/api/jobs/${jobId}`).expect(200);
    expect(['cancelled', 'in_progress']).toContain(cancelRes.body.status);
    expect(cancelRes.body.urls.some((u: any) => u.status === 'cancelled')).toBe(true);

    await waitUntil(async () => {
      const detail = await request(app.getHttpServer()).get(`/api/jobs/${jobId}`).expect(200);
      return detail.body.status !== 'in_progress';
    });
    const finalDetail = await request(app.getHttpServer()).get(`/api/jobs/${jobId}`).expect(200);
    expect(finalDetail.body.status).toBe('cancelled');
  });

  it('GET /api/jobs/:id returns 404 for an unknown job', async () => {
    await request(app.getHttpServer()).get('/api/jobs/does-not-exist').expect(404);
  });

  it('DELETE /api/jobs/:id returns 404 for an unknown job', async () => {
    await request(app.getHttpServer()).delete('/api/jobs/does-not-exist').expect(404);
  });

  it('GET /api/health reports ok', async () => {
    await request(app.getHttpServer()).get('/api/health').expect(200, { status: 'ok' });
  });
});
