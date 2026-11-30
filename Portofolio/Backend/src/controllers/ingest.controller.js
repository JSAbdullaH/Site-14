const ingestService = require('../services/ingest.service');
const deviceService = require('../services/device.service');
const meService = require('../services/me.service');

async function readings(req, res) {
  res.json(await ingestService.ingest(req.device, req.body));
}

async function heartbeat(req, res) {
  res.json(await ingestService.heartbeat(req.device, req.body));
}

async function site(req, res) {
  res.json(await ingestService.siteOf(req.device));
}

async function disconnect(req, res) {
  await deviceService.disconnect(req.device);
  res.status(204).end();
}

async function myToday(req, res) {
  res.json(await meService.today(req.device));
}

async function myTasks(req, res) {
  res.json(await meService.tasks(req.device));
}

module.exports = { readings, heartbeat, site, disconnect, myToday, myTasks };
