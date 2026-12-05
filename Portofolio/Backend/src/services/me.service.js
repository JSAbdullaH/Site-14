// What the wearer sees about themselves in the app: today's work and their tasks.
// Authenticated as the device, so it only ever shows the employee the device is assigned to.
const { prisma, forCompany } = require('../config/db');
const AppError = require('../utils/AppError');
const { todayInRiyadh, minutesBetween } = require('../utils/day');
const { dailyRecord } = require('./record.service');
const { history } = require('./history.service');

const TASK_ORDER = { in_progress: 0, todo: 1, done: 2 };
const day = (d) => d.toISOString().slice(0, 10);

async function wearerOf(device) {
  const d = await prisma.device.findUnique({
    where: { id: device.id },
    select: { companyId: true, employee: { select: { id: true, fullName: true } } },
  });
  if (!d || !d.employee) {
    throw new AppError(409, 'DEVICE_UNASSIGNED', 'This device is not assigned to an employee yet.');
  }
  return { companyId: d.companyId, employee: d.employee, auth: { companyId: d.companyId, db: forCompany(d.companyId) } };
}

// Only today (Saudi time): hours on site, time per zone, and each visit with what happened.
async function today(device) {
  const { employee, auth } = await wearerOf(device);
  const date = todayInRiyadh();
  const [record, timeline] = await Promise.all([dailyRecord(auth, employee.id, date), history(auth, employee.id, date)]);
  const now = new Date();
  const open = timeline.sessions.find((s) => !s.ended_at);

  return {
    date,
    employee: { full_name: employee.fullName },
    on_shift: Boolean(open),
    shift_started_at: open ? open.started_at : null,
    first_seen: record.attendance.first_seen.value,
    last_seen: record.attendance.last_seen.value,
    worked_minutes: record.attendance.worked_minutes.value,
    corrected: record.has_corrections,
    offline_minutes: record.offline_minutes,
    minutes_by_zone: record.minutes_by_zone.map((z) => ({
      zone: z.zone ? { id: z.zone.id, name: z.zone.name, is_outdoor: z.zone.is_outdoor } : null,
      minutes: z.minutes,
    })),
    sessions: timeline.sessions.map((s) => ({
      id: s.session_id,
      site: s.site.name,
      started_at: s.started_at,
      ended_at: s.ended_at,
      minutes: minutesBetween(new Date(s.started_at), s.ended_at ? new Date(s.ended_at) : now),
      events: s.events.map((e) => ({ type: e.type, at: e.at, zone: e.zone ? e.zone.name : null, minutes: e.minutes ?? null })),
    })),
    alerts: record.alerts.length,
  };
}

// Today's and upcoming tasks, plus earlier ones still not done.
async function tasks(device) {
  const { employee, auth } = await wearerOf(device);
  const date = new Date(`${todayInRiyadh()}T00:00:00Z`);
  const rows = await auth.db.task.findMany({
    where: { employeeId: employee.id, OR: [{ scheduledFor: { gte: date } }, { status: { not: 'done' } }] },
    orderBy: [{ scheduledFor: 'asc' }, { createdAt: 'asc' }],
    take: 100,
    select: {
      id: true,
      title: true,
      status: true,
      scheduledFor: true,
      completedAt: true,
      site: { select: { name: true } },
      creator: { select: { fullName: true } },
    },
  });
  const today = day(date);
  return {
    date: today,
    data: rows
      .map((t) => ({
        id: t.id,
        title: t.title,
        status: t.status,
        scheduled_for: day(t.scheduledFor),
        overdue: day(t.scheduledFor) < today && t.status !== 'done',
        completed_at: t.completedAt ? t.completedAt.toISOString() : null,
        site: t.site.name,
        assigned_by: t.creator.fullName,
      }))
      .sort((a, b) => a.scheduled_for.localeCompare(b.scheduled_for) || TASK_ORDER[a.status] - TASK_ORDER[b.status]),
  };
}

module.exports = { today, tasks };
