// The marketing QR code: a visitor enters their email and gets a read-only ("viewer")
// session in the demo company. They can read what a site manager reads and change nothing.
const request = require('supertest');
const app = require('../src/app');
const config = require('../src/config');
const { prisma, forCompany } = require('../src/config/db');
const userModel = require('../src/models/user.model');
const { pool, truncateAll } = require('./setup');

const api = (path) => `/api/v1${path}`;
const bearer = (token) => ({ Authorization: `Bearer ${token}` });
const visit = (body) => request(app).post(api('/auth/visitor')).send(body);

let companyId;
const original = config.DEMO_COMPANY_ID;

beforeEach(async () => {
  await truncateAll();
  const { rows } = await pool.query("INSERT INTO companies (name) VALUES ('Demo Co') RETURNING id");
  companyId = rows[0].id;
  config.DEMO_COMPANY_ID = companyId;
});

afterAll(async () => {
  config.DEMO_COMPANY_ID = original;
  await prisma.$disconnect();
  await pool.end();
});

describe('POST /auth/visitor', () => {
  test('starts a viewer session in the demo company', async () => {
    const res = await visit({ email: 'Guest@Example.test', full_name: 'Guest Manager' }).expect(200);
    expect(res.body.access_token).toEqual(expect.any(String));
    expect(res.body.user).toMatchObject({
      email: 'guest@example.test',
      full_name: 'Guest Manager',
      role: 'viewer',
      company_id: companyId,
      invitation_pending: false,
    });
    expect(res.headers['set-cookie'].join(';')).toMatch(/site14_refresh=/);
  });

  test('the same email comes back to the same account', async () => {
    const a = await visit({ email: 'guest@example.test' }).expect(200);
    const b = await visit({ email: 'guest@example.test' }).expect(200);
    expect(b.body.user.id).toBe(a.body.user.id);
  });

  test('refuses an email that belongs to a real account', async () => {
    await pool.query(
      "INSERT INTO users (company_id, full_name, email, password_hash, role) VALUES ($1, 'Real Admin', 'admin@example.test', 'x', 'company_admin')",
      [companyId],
    );
    const res = await visit({ email: 'admin@example.test' }).expect(409);
    expect(res.body.error.code).toBe('ACCOUNT_EXISTS');
  });

  test('is off when no demo company is set', async () => {
    config.DEMO_COMPANY_ID = undefined;
    const res = await visit({ email: 'guest@example.test' }).expect(404);
    expect(res.body.error.code).toBe('VISITOR_ACCESS_OFF');
  });

  test('a viewer cannot sign in with a password or reset one', async () => {
    await visit({ email: 'guest@example.test' }).expect(200);
    await request(app).post(api('/auth/login')).send({ email: 'guest@example.test', password: 'anything-12345' }).expect(401);
    const check = await request(app).post(api('/auth/check-email')).send({ email: 'guest@example.test' }).expect(200);
    expect(check.body.invitation_pending).toBe(false);
  });

  test('the session refreshes', async () => {
    const res = await visit({ email: 'guest@example.test' }).expect(200);
    const refreshed = await request(app)
      .post(api('/auth/refresh'))
      .send({ refresh_token: res.body.refresh_token })
      .expect(200);
    expect(refreshed.body.user.role).toBe('viewer');
  });
});

describe('a viewer is read-only', () => {
  let token;
  beforeEach(async () => {
    token = (await visit({ email: 'guest@example.test' }).expect(200)).body.access_token;
  });

  test('reads what a site manager reads', async () => {
    await request(app).get(api('/sites')).set(bearer(token)).expect(200);
    await request(app).get(api('/tasks')).set(bearer(token)).expect(200);
    await request(app).get(api('/companies/me')).set(bearer(token)).expect(200);
  });

  test('admin-only reads stay closed', async () => {
    await request(app).get(api('/users')).set(bearer(token)).expect(403);
  });

  test('every write is refused', async () => {
    const res = await request(app).post(api('/tasks')).set(bearer(token)).send({ title: 'x' }).expect(403);
    expect(res.body.error.code).toBe('READ_ONLY');
    await request(app).patch(api('/users/me')).set(bearer(token)).send({ full_name: 'New Name' }).expect(403);
    await request(app).post(api('/sites')).set(bearer(token)).send({}).expect(403);
  });

  test('can still sign out', async () => {
    await request(app).post(api('/auth/logout')).set(bearer(token)).send({}).expect(204);
  });

  test('is not listed in the team', async () => {
    await pool.query(
      "INSERT INTO users (company_id, full_name, email, password_hash, role, is_email_verified) VALUES ($1, 'Admin', 'admin@example.test', 'x', 'company_admin', true)",
      [companyId],
    );
    const team = await userModel.list(forCompany(companyId));
    expect(team.map((u) => u.email)).toEqual(['admin@example.test']);
  });
});
