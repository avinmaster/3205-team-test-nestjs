import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import request from 'supertest';
import { AppModule } from '../src/app.module';

describe('Swagger docs (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');

    const config = new DocumentBuilder().setTitle('URL Checker API').setVersion('1.0').build();
    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('api/docs', app, document);

    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('serves the OpenAPI JSON document with the jobs endpoints described', async () => {
    const res = await request(app.getHttpServer()).get('/api/docs-json').expect(200);

    expect(res.body.paths).toHaveProperty('/api/jobs');
    expect(res.body.paths['/api/jobs']).toHaveProperty('post');
    expect(res.body.paths['/api/jobs']).toHaveProperty('get');
    expect(res.body.paths).toHaveProperty('/api/jobs/{id}');
  });

  it('serves the Swagger UI page', async () => {
    const res = await request(app.getHttpServer()).get('/api/docs').expect(200);
    expect(res.text).toContain('swagger-ui');
  });
});
