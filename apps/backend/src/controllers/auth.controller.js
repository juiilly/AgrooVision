import { loginUser, refreshSession, registerUser, revokeSession } from '../services/auth.service.js';
import { store } from '../models/store.js';

export const register = async (req, res, next) => {
  try {
    const user = await registerUser(req.body);
    res.status(201).json({ user });
  } catch (error) {
    next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const result = await loginUser(req.body);
    res.json(result);
  } catch (error) {
    next(error);
  }
};

export const me = (req, res) => {
  res.json({ user: req.user, session: req.session });
};

export const refresh = (req, res, next) => {
  try {
    const result = refreshSession(req.body.refreshToken);
    res.json(result);
  } catch (error) {
    next(error);
  }
};

export const logout = (req, res) => {
  revokeSession(req.session.id);
  res.json({ message: 'Logged out successfully' });
};

export const listUsers = (req, res) => {
  const allUsers = store.users.map(({ passwordHash, ...user }) => user);
  res.json({ users: allUsers });
};
