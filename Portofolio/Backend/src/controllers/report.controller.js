const reportService = require('../services/report.service');

async function generate(req, res) {
  const { pdf, reference } = await reportService.generate(req.auth, req.validQuery);
  res
    .status(201)
    .type('application/pdf')
    .attachment(`${reference}.pdf`)
    .set('X-Report-Reference', reference)
    .send(pdf);
}

async function verify(req, res) {
  res.json(await reportService.verify(req.params.reference));
}

async function history(req, res) {
  res.json({ data: await reportService.history(req.auth, req.validQuery) });
}

async function file(req, res) {
  const { reference, pdf } = await reportService.file(req.auth, req.params.reference);
  res.type('application/pdf').attachment(`${reference}.pdf`).send(pdf);
}

module.exports = { generate, verify, history, file };
