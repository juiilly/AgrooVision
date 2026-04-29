import { verifyAccessToken } from '../services/token.service.js';
import { getUserById } from '../services/auth.service.js';
import { store } from '../models/store.js';

export const authenticate = (req, res, next) => {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Missing or invalid authorization header' });
  }

  try {
    const token = header.slice(7);
    const payload = verifyAccessToken(token);
    const session = store.sessions.find((item) => item.id === payload.sessionId);
    const user = getUserById(payload.sub);

    if (!session || !user) {
      return res.status(401).json({ message: 'Session is no longer valid' });
    }

    req.user = user;
    req.session = session;
    return next();
  } catch (error) {
    return res.status(401).json({ message: 'Unauthorized' });
  }
};

export const authorize = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({ message: 'Forbidden' });
  }

  return next();
};
