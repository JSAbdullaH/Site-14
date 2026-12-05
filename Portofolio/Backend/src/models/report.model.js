const { prisma } = require('../config/db');

function create(db, data) {
  return db.report.create({ data });
}

function findByReference(referenceNumber) {
  return prisma.report.findUnique({
    where: { referenceNumber },
    select: {
      referenceNumber: true,
      reportType: true,
      periodStart: true,
      periodEnd: true,
      sha256: true,
      fileSizeBytes: true,
      createdAt: true,
      site: { select: { name: true, client: true } },
      creator: { select: { fullName: true } },
    },
  });
}

function listForCompany(db, { siteId, limit }) {
  return db.report.findMany({
    where: siteId ? { siteId } : {},
    orderBy: { createdAt: 'desc' },
    take: limit,
    select: {
      referenceNumber: true,
      reportType: true,
      periodStart: true,
      periodEnd: true,
      fileSizeBytes: true,
      createdAt: true,
      site: { select: { id: true, name: true } },
      creator: { select: { fullName: true } },
    },
  });
}

function findFile(db, referenceNumber) {
  return db.report.findFirst({
    where: { referenceNumber },
    select: { referenceNumber: true, filePath: true },
  });
}

module.exports = { create, findByReference, listForCompany, findFile };
