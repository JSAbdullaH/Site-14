const AppError = require('../utils/AppError');
const { verifyAccessToken } = require('../utils/jwt');
const userModel = require('../models/user.model');
const { forCompany } = require('../config/db');
const ingestService = require('../services/ingest.service');

// Requests that only read. A viewer can send these and nothing else.
const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);
// Writes a viewer still needs: ending their own session and clearing their notification badge.
const VIEWER_WRITES = new Set(['/api/v1/auth/logout', '/api/v1/notifications/read']);

const readOnly = () => new AppError(403, 'READ_ONLY', 'This is a view-only visitor account. Changes are not saved.');

const unauthenticated = (message = 'Authentication required') => new AppError(401, 'UNAUTHENTICATED',
message);

async function authenticate(req, _res, next) {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) throw unauthenticated();
    const claims = verifyAccessToken(header.slice(7).trim());

    const user = await userModel.findById(claims.userId);
    if (!user || !user.isActive || user.companyId !== claims.companyId) {
        throw unauthenticated('Invalid or expired token');
    }
    // Enforced here, for every route, so a new route cannot forget it.
    if (user.role === 'viewer' && !SAFE_METHODS.has(req.method) && !VIEWER_WRITES.has(req.originalUrl.split('?')[0])) {
        throw readOnly();
    }
    req.auth = { userId: user.id, companyId: user.companyId, role: user.role, db: forCompany(user.companyId) };
    next();
}

const requireRole = (...allowed) => (req, _res, next) => {
    const auth = req.auth;
    if (!auth) throw unauthenticated();
    if (auth.role === 'company_admin' || allowed.includes(auth.role)) return next();
    // A viewer reads what a site manager can read. Admin-only pages stay closed.
    if (auth.role === 'viewer' && allowed.includes('site_manager') && SAFE_METHODS.has(req.method)) return next();
    throw new AppError(403, 'FORBIDDEN', 'You do not have permission to do this');
};

const requireAdmin = requireRole('company_admin');

// Devices do not sign in. Each sends its serial and the key it was given at registration.
async function authenticateDevice(req, _res, next) {
    req.device = await ingestService.authenticate(req.get('X-Device-Serial'), req.get('X-Device-Key'));
    next();
}

module.exports = { authenticate, requireRole, requireAdmin, authenticateDevice };
