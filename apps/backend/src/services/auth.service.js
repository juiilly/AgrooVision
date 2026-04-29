import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { store } from '../models/store.js';
import { db } from '../utils/database.js';
import { ApiError } from '../utils/api-error.js';
import { signAccessToken, signRefreshToken, verifyRefreshToken } from './token.service.js';

const sanitizeUser = ({ passwordHash, ...user }) => user;

const buildSession = (user) => {
  const sessionId = crypto.randomUUID();
  const refreshTokenId = crypto.randomUUID();
  const accessToken = signAccessToken({
    sub: user.id,
    role: user.role,
    email: user.email,
    sessionId
  });
  const refreshToken = signRefreshToken({
    sub: user.id,
    sessionId,
    refreshTokenId
  });

  const session = {
    id: sessionId,
    userId: user.id,
    refreshTokenId,
    createdAt: new Date().toISOString(),
    lastRefreshedAt: new Date().toISOString()
  };

  db.push('sessions', session);

  return {
    accessToken,
    refreshToken,
    session
  };
};

export const registerUser = async ({ name, email, password, role }) => {
  const normalizedEmail = email.toLowerCase();
  const existing = store.users.find((user) => user.email === normalizedEmail);
  if (existing) {
    throw new ApiError(409, 'User with this email already exists');
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = {
    id: `usr_${crypto.randomUUID().slice(0, 8)}`,
    name,
    email: normalizedEmail,
    passwordHash,
    role
  };

  db.push('users', user);
  return sanitizeUser(user);
};

export const loginUser = async ({ email, password }) => {
  const user = store.users.find((item) => item.email === email.toLowerCase());
  if (!user) {
    throw new ApiError(401, 'Invalid email or password');
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    throw new ApiError(401, 'Invalid email or password');
  }

  const { accessToken, refreshToken, session } = buildSession(user);

  return {
    accessToken,
    refreshToken,
    user: sanitizeUser(user),
    sessionId: session.id
  };
};

export const refreshSession = (refreshToken) => {
  let payload;

  try {
    payload = verifyRefreshToken(refreshToken);
  } catch (error) {
    throw new ApiError(401, 'Refresh token is invalid or expired');
  }

  const session = store.sessions.find(
    (item) => item.id === payload.sessionId && item.refreshTokenId === payload.refreshTokenId
  );
  const user = store.users.find((item) => item.id === payload.sub);

  if (!session || !user) {
    throw new ApiError(401, 'Session is no longer valid');
  }

  const nextRefreshTokenId = crypto.randomUUID();
  db.replace('sessions', (sessions) =>
    sessions.map((item) =>
      item.id === session.id
        ? { ...item, refreshTokenId: nextRefreshTokenId, lastRefreshedAt: new Date().toISOString() }
        : item
    )
  );

  return {
    accessToken: signAccessToken({
      sub: user.id,
      role: user.role,
      email: user.email,
      sessionId: session.id
    }),
    refreshToken: signRefreshToken({
      sub: user.id,
      sessionId: session.id,
      refreshTokenId: nextRefreshTokenId
    }),
    user: sanitizeUser(user),
    sessionId: session.id
  };
};

export const revokeSession = (sessionId) => {
  db.replace('sessions', (sessions) => sessions.filter((item) => item.id !== sessionId));
};

export const getUserById = (userId) => {
  const user = store.users.find((item) => item.id === userId);
  return user ? sanitizeUser(user) : null;
};
