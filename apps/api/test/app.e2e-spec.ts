import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';

describe('AppController (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('Auth', () => {
    it('/api/auth/signup (POST) - should reject invalid email', () => {
      return request(app.getHttpServer())
        .post('/api/auth/signup')
        .send({ email: 'invalid', password: 'password123' })
        .expect(400);
    });

    it('/api/auth/signup (POST) - should reject short password', () => {
      return request(app.getHttpServer())
        .post('/api/auth/signup')
        .send({ email: 'test@test.com', password: 'short' })
        .expect(400);
    });

    it('/api/auth/login (POST) - should reject invalid credentials', () => {
      return request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ email: 'nonexistent@test.com', password: 'password123' })
        .expect(401);
    });
  });

  describe('Protected routes', () => {
    it('/api/projects (GET) - should require authentication', () => {
      return request(app.getHttpServer()).get('/api/projects').expect(401);
    });

    it('/api/teams (GET) - should require authentication', () => {
      return request(app.getHttpServer()).get('/api/teams').expect(401);
    });
  });
});
