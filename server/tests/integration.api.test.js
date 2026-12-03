import request from 'supertest';

// Ensure test environment defaults before loading app/env
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'sweety_test_secret_key_for_jest_only';
process.env.APP_TIMEZONE = process.env.APP_TIMEZONE || 'Asia/Kolkata';
if (process.env.TEST_DATABASE_URL && !process.env.TEST_DIRECT_URL) {
  process.env.TEST_DIRECT_URL = process.env.TEST_DATABASE_URL;
}

const { default: app } = await import('../src/app.js');
const { default: prisma } = await import('../src/config/prisma.js');

const TEST_DOMAIN = '@test-sweety.local';

function uniqueEmail(prefix) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}${TEST_DOMAIN}`;
}

describe('Sweety API Integration Tests (PostgreSQL + Prisma)', () => {
  let dbAvailable = false;

  beforeAll(async () => {
    try {
      await prisma.$connect();
      await prisma.$queryRaw`SELECT 1`;
      dbAvailable = true;
    } catch (err) {
      dbAvailable = false;
      throw new Error(
        `PostgreSQL test database is not reachable (${err.message}). Configure TEST_DATABASE_URL or DATABASE_URL and run migrations before running integration tests.`
      );
    }
  });

  afterAll(async () => {
    if (dbAvailable) {
      await prisma.user.deleteMany({
        where: {
          email: { endsWith: TEST_DOMAIN },
        },
      });
    }
    await prisma.$disconnect();
  });

  describe('Authentication Module', () => {
    const userEmail = uniqueEmail('auth');
    const userPassword = 'Password@123';

    test('1. Successful registration', async () => {
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({
          name: '  Alice Test  ',
          email: `  ${userEmail.toUpperCase()}  `,
          password: userPassword,
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user.name).toBe('Alice Test');
      expect(res.body.data.user.email).toBe(userEmail.toLowerCase());
      expect(res.body.data.user.passwordHash).toBeUndefined();
      expect(res.body.data.user.password_hash).toBeUndefined();
    });

    test('2. Duplicate email rejection', async () => {
      const res = await request(app).post('/api/v1/auth/register').send({
        name: 'Alice Duplicate',
        email: userEmail.toUpperCase(),
        password: userPassword,
      });

      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);
    });

    test('3. Successful login with HttpOnly cookie and /auth/me verification', async () => {
      const agent = request.agent(app);
      const loginRes = await agent.post('/api/v1/auth/login').send({
        email: userEmail,
        password: userPassword,
      });

      expect(loginRes.status).toBe(200);
      expect(loginRes.body.success).toBe(true);
      expect(loginRes.body.data.user.email).toBe(userEmail);
      expect(loginRes.headers['set-cookie']).toBeDefined();
      expect(loginRes.headers['set-cookie'][0]).toMatch(/HttpOnly/i);

      const meRes = await agent.get('/api/v1/auth/me');
      expect(meRes.status).toBe(200);
      expect(meRes.body.data.user.email).toBe(userEmail);

      const logoutRes = await agent.post('/api/v1/auth/logout');
      expect(logoutRes.status).toBe(200);

      const meAfterLogout = await agent.get('/api/v1/auth/me');
      expect(meAfterLogout.status).toBe(401);
    });

    test('4. Incorrect password rejection', async () => {
      const res = await request(app).post('/api/v1/auth/login').send({
        email: userEmail,
        password: 'WrongPassword@999',
      });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    test('5. Unauthenticated API access rejection', async () => {
      const [readingsRes, createRes, reportsRes, meRes] = await Promise.all([
        request(app).get('/api/v1/readings'),
        request(app).post('/api/v1/readings').send({
          readingDate: '2026-10-15',
          slot: 'morning',
          value: 110,
        }),
        request(app).get('/api/v1/reports/daily?date=2026-10-15'),
        request(app).get('/api/v1/auth/me'),
      ]);

      expect(readingsRes.status).toBe(401);
      expect(createRes.status).toBe(401);
      expect(reportsRes.status).toBe(401);
      expect(meRes.status).toBe(401);
    });
  });

  describe('Blood Glucose Readings Module & User Isolation', () => {
    let agentA;
    let agentB;
    let createdReadingId;
    const baseDate = '2025-11-10';

    beforeAll(async () => {
      const emailA = uniqueEmail('user-a');
      const emailB = uniqueEmail('user-b');
      const pass = 'Sweety@123';

      await request(app).post('/api/v1/auth/register').send({ name: 'User A', email: emailA, password: pass });
      await request(app).post('/api/v1/auth/register').send({ name: 'User B', email: emailB, password: pass });

      agentA = request.agent(app);
      agentB = request.agent(app);

      await agentA.post('/api/v1/auth/login').send({ email: emailA, password: pass });
      await agentB.post('/api/v1/auth/login').send({ email: emailB, password: pass });
    });

    test('6. Successful reading creation', async () => {
      const res = await agentA.post('/api/v1/readings').send({
        readingDate: baseDate,
        slot: 'morning',
        value: 110,
      });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.reading.readingDate).toBe(baseDate);
      expect(res.body.data.reading.slot).toBe('morning');
      expect(res.body.data.reading.value).toBe(110);
      createdReadingId = res.body.data.reading.id;
    });

    test('7. Missing value rejection', async () => {
      const res = await agentA.post('/api/v1/readings').send({
        readingDate: baseDate,
        slot: 'after_breakfast',
        value: '',
      });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toBe('Please enter a glucose value.');
    });

    test('8. Value below 40 rejection', async () => {
      const res = await agentA.post('/api/v1/readings').send({
        readingDate: baseDate,
        slot: 'after_breakfast',
        value: 39,
      });

      expect(res.status).toBe(400);
      expect(res.body.message).toBe('Value must be between 40 and 600 mg/dl.');
    });

    test('9. Value above 600 rejection', async () => {
      const res = await agentA.post('/api/v1/readings').send({
        readingDate: baseDate,
        slot: 'after_breakfast',
        value: 601,
      });

      expect(res.status).toBe(400);
      expect(res.body.message).toBe('Value must be between 40 and 600 mg/dl.');
    });

    test('10. Decimal value rejection', async () => {
      const res = await agentA.post('/api/v1/readings').send({
        readingDate: baseDate,
        slot: 'after_breakfast',
        value: 110.5,
      });

      expect(res.status).toBe(400);
      expect(res.body.message).toBe('Value must be between 40 and 600 mg/dl.');
    });

    test('11. Duplicate slot rejection', async () => {
      const res1 = await agentA.post('/api/v1/readings').send({
        readingDate: baseDate,
        slot: 'after_lunch',
        value: 145,
      });
      expect(res1.status).toBe(201);

      const res2 = await agentA.post('/api/v1/readings').send({
        readingDate: baseDate,
        slot: 'after_lunch',
        value: 150,
      });
      expect(res2.status).toBe(409);
      expect(res2.body.message).toBe('You already have an After lunch reading for this date.');
    });

    test('12. Fifth daily reading rejection', async () => {
      await agentA.post('/api/v1/readings').send({
        readingDate: baseDate,
        slot: 'after_breakfast',
        value: 135,
      });
      await agentA.post('/api/v1/readings').send({
        readingDate: baseDate,
        slot: 'after_dinner',
        value: 128,
      });

      const fifthRes = await agentA.post('/api/v1/readings').send({
        readingDate: baseDate,
        slot: 'morning',
        value: 105,
      });

      expect(fifthRes.status).toBe(400);
      expect(fifthRes.body.message).toBe('You can add only 4 readings per day.');
    });

    test('13. Future date rejection', async () => {
      const res = await agentA.post('/api/v1/readings').send({
        readingDate: '2099-12-31',
        slot: 'morning',
        value: 105,
      });

      expect(res.status).toBe(400);
      expect(res.body.message).toBe('Date cannot be in the future.');
    });

    test('14. Successful reading update', async () => {
      const res = await agentA.put(`/api/v1/readings/${createdReadingId}`).send({
        readingDate: baseDate,
        slot: 'morning',
        value: 118,
      });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.reading.value).toBe(118);
    });

    test('16. Cross-user reading access rejection', async () => {
      const getRes = await agentB.get(`/api/v1/readings/${createdReadingId}`);
      expect(getRes.status).toBe(404);

      const putRes = await agentB.put(`/api/v1/readings/${createdReadingId}`).send({
        readingDate: baseDate,
        slot: 'morning',
        value: 99,
      });
      expect(putRes.status).toBe(404);

      const delRes = await agentB.delete(`/api/v1/readings/${createdReadingId}`);
      expect(delRes.status).toBe(404);

      const listRes = await agentB.get('/api/v1/readings');
      expect(listRes.status).toBe(200);
      expect(listRes.body.data.readings).toHaveLength(0);
    });

    test('15. Successful reading deletion', async () => {
      const res = await agentA.delete(`/api/v1/readings/${createdReadingId}`);
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      const getAfterDelete = await agentA.get(`/api/v1/readings/${createdReadingId}`);
      expect(getAfterDelete.status).toBe(404);
    });
  });

  describe('Reporting Module', () => {
    let agent;

    beforeAll(async () => {
      const email = uniqueEmail('reports');
      const pass = 'Sweety@123';
      await request(app).post('/api/v1/auth/register').send({ name: 'Report User', email, password: pass });
      agent = request.agent(app);
      await agent.post('/api/v1/auth/login').send({ email, password: pass });

      // Seed controlled readings across dates for exact math assertions:
      // 2025-12-20 (previous year December)
      await agent.post('/api/v1/readings').send({ readingDate: '2025-12-20', slot: 'morning', value: 95 });
      await agent.post('/api/v1/readings').send({ readingDate: '2025-12-20', slot: 'after_dinner', value: 140 });

      // 2026-09-10 and 2026-09-25 (September 2026)
      await agent.post('/api/v1/readings').send({ readingDate: '2026-09-10', slot: 'morning', value: 100 });
      await agent.post('/api/v1/readings').send({ readingDate: '2026-09-25', slot: 'after_lunch', value: 155 });

      // 2026-10-01 and 2026-10-15 (October 2026) + 2026-10-20 (outside Oct 15 MTD)
      await agent.post('/api/v1/readings').send({ readingDate: '2026-10-01', slot: 'morning', value: 90 });
      await agent.post('/api/v1/readings').send({ readingDate: '2026-10-15', slot: 'after_dinner', value: 130 });
      await agent.post('/api/v1/readings').send({ readingDate: '2026-10-15', slot: 'morning', value: 110 });
      await agent.post('/api/v1/readings').send({ readingDate: '2026-10-15', slot: 'after_lunch', value: 160 });
      await agent.post('/api/v1/readings').send({ readingDate: '2026-10-15', slot: 'after_breakfast', value: 145 });
      await agent.post('/api/v1/readings').send({ readingDate: '2026-10-20', slot: 'morning', value: 220 });
    });

    test('17. Correct daily highest, lowest, average, count, and slot order', async () => {
      const res = await agent.get('/api/v1/reports/daily?date=2026-10-15');
      expect(res.status).toBe(200);
      expect(res.body.data).toMatchObject({
        reportType: 'daily',
        startDate: '2026-10-15',
        endDate: '2026-10-15',
        statistics: {
          highest: 160,
          lowest: 110,
          average: 136.3, // (110+145+160+130)/4 = 136.25 -> 136.3
          totalReadings: 4,
        },
      });
      expect(res.body.data.readings.map((r) => r.slot)).toEqual([
        'morning',
        'after_breakfast',
        'after_lunch',
        'after_dinner',
      ]);
    });

    test('18. Correct month-to-date boundaries', async () => {
      const res = await agent.get('/api/v1/reports/month-to-date?date=2026-10-15');
      expect(res.status).toBe(200);
      // Includes 2026-10-01 (90) and 2026-10-15 (110,145,160,130); excludes 2026-10-20 (220)
      expect(res.body.data.startDate).toBe('2026-10-01');
      expect(res.body.data.endDate).toBe('2026-10-15');
      expect(res.body.data.statistics).toEqual({
        highest: 160,
        lowest: 90,
        average: 127, // (90+110+145+160+130)/5 = 635/5 = 127
        totalReadings: 5,
      });
    });

    test('19. Correct previous-month boundaries', async () => {
      const res = await agent.get('/api/v1/reports/monthly?date=2026-10-15');
      expect(res.status).toBe(200);
      expect(res.body.data.startDate).toBe('2026-09-01');
      expect(res.body.data.endDate).toBe('2026-09-30');
      expect(res.body.data.statistics).toEqual({
        highest: 155,
        lowest: 100,
        average: 127.5,
        totalReadings: 2,
      });
    });

    test('20. Correct empty report response', async () => {
      const res = await agent.get('/api/v1/reports/daily?date=2024-05-05');
      expect(res.status).toBe(200);
      expect(res.body.data).toEqual({
        reportType: 'daily',
        startDate: '2024-05-05',
        endDate: '2024-05-05',
        statistics: {
          highest: null,
          lowest: null,
          average: null,
          totalReadings: 0,
        },
        readings: [],
      });
    });

    test('21. Correct January-to-December previous-year handling', async () => {
      const res = await agent.get('/api/v1/reports/monthly?date=2026-01-15');
      expect(res.status).toBe(200);
      expect(res.body.data.startDate).toBe('2025-12-01');
      expect(res.body.data.endDate).toBe('2025-12-31');
      expect(res.body.data.statistics).toEqual({
        highest: 140,
        lowest: 95,
        average: 117.5,
        totalReadings: 2,
      });
    });
  });
});
