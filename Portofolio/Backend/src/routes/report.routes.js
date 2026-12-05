const { Router } = require('express');
const { authenticate, requireRole } = require('../middlewares/auth.middleware');
const { validateQuery, validateParams } = require('../middlewares/validate.middleware');
const s = require('../utils/schemas');
const reportController = require('../controllers/report.controller');

const router = Router();

router.get('/verify/:reference', validateParams(s.referenceParams), reportController.verify);

router.use(authenticate);
router.get('/', requireRole('site_manager'), validateQuery(s.generateReportQuery), reportController.generate);
router.get('/history', requireRole('site_manager'), validateQuery(s.reportHistoryQuery), reportController.history);
router.get('/:reference/file', requireRole('site_manager'), validateParams(s.referenceParams), reportController.file);

module.exports = router;
