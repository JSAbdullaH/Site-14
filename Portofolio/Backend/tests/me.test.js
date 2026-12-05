const request = require('supertest');
const app = require('../src/app');
const { prisma } = require('../src/config/db');
const { sha256 } = require('../src/utils/tokens');
const { pool, truncateAll, makeCompany } = require('./setup');

const api = (path) => `/api/v1${path}`;
const MINUTE = 60_000;
const IN_ZONE = { latitude: 24.7, longitude: 46.6 };

const asDevice = (c, path) => request(app).get(api(path)).set('X-Device-Serial', `GPS-${c.tag}`).set('X-Device-Key', `key-${c.tag}`);
const send = (c, readings) =>
  request(app).post(api('/ingest/readings')).set('X-Device-Serial', `GPS-${c.tag}`).set('X-Device-Key', `key-${c.tag}`).send({ readings });

let a;
beforeEach(async () => {
  await truncateAll();
  a = { ...(await makeCompany('A')), tag: 'A' };
  await pool.query('UPDATE devices SET api_key_hash = $2 WHERE id = $1', [a.deviceId, sha256('key-A')]);
});
afterAll(async () => {
  await prisma.$disconnect();
  await pool.end();
});

describe('GET /ingest/me/today', () => {
  test("shows the wearer's hours, zones and visits for today", async () => {
    const start = new Date(Date.now() - 30 * MINUTE);
    await send(a, [
      { recorded_at: start.toISOString(), ...IN_ZONE },
      { recorded_at: new Date(start.getTime() + 10 * MINUTE).toISOString(), ...IN_ZONE },
    ]).expect(200);

    const res = await asDevice(a, '/ingest/me/today').expect(200);
    expect(res.body).toMatchObject({
      employee: { full_name: 'Worker A' },
      on_shift: true,
      worked_minutes: expect.any(Number),
      minutes_by_zone: [expect.objectContaining({ zone: expect.objectContaining({ name: 'Roof A' }) })],
      sessions: [expect.objectContaining({ site: 'Site A', ended_at: null, events: expect.any(Array) })],
    });
    expect(res.body.worked_minutes).toBeGreaterThanOrEqual(29);
  });

  test('an unassigned device gets a clear refusal', async () => {
    await pool.query('UPDATE devices SET employee_id = NULL WHERE id = $1', [a.deviceId]);
    expect((await asDevice(a, '/ingest/me/today').expect(409)).body.error.code).toBe('DEVICE_UNASSIGNED');
  });
});

describe('GET /ingest/me/tasks', () => {
  test("lists only the wearer's open and upcoming tasks", async () => {
    const add = (title, days, status = 'todo') =>
      pool.query(
        `INSERT INTO tasks (company_id, site_id, employee_id, created_by, title, status, scheduled_for)
         VALUES ($1, $2, $3, $4, $5, $6, (timezone('Asia/Riyadh', now()))::date + $7::int)`,
        [a.companyId, a.siteId, a.employeeId, a.userId, title, status, days],
      );
    await add('Today', 0);
    await add('Old and open', -2);
    await add('Old and done', -2, 'done');
    await add('Tomorrow', 1);

    const res = await asDevice(a, '/ingest/me/tasks').expect(200);
    expect(res.body.data.map((t) => t.title)).toEqual(['Old and open', 'Today', 'Tomorrow']);
    expect(res.body.data[0]).toMatchObject({ overdue: true, site: 'Site A' });
  });
});
