const bcrypt = require('bcryptjs');

async function auth(req, res, next) {
    if (process.env.AUTH_ENABLED !== 'true') return next();
    if (req.method === 'GET') return next();

    const authHeader = req.headers['authorization'];
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ success: false, message: 'Authorization header required', code: 401 });
    }

    const password = authHeader.slice(7);
    const valid = await bcrypt.compare(password, process.env.ADMIN_PASSWORD_HASH);
    if (!valid) {
        return res.status(403).json({ success: false, message: 'Invalid password', code: 403 });
    }

    next();
}

module.exports = auth;
