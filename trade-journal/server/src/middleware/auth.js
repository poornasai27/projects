import jwt from 'jsonwebtoken';
import User from '../models/User.js';

let cachedDefaultUser = null;

async function getDefaultUser() {
  if (cachedDefaultUser) {
    const exists = await User.findById(cachedDefaultUser._id);
    if (exists) return exists;
  }
  let user = (await User.findOne({ role: 'owner' })) || (await User.findOne());
  if (!user) {
    user = await User.create({
      name: process.env.USER_1_NAME || 'Me',
      email: (process.env.USER_1_EMAIL || 'me@example.com').toLowerCase(),
      role: 'owner',
      passwordHash: await User.hashPassword(process.env.USER_1_PASSWORD || 'ChangeMe123!'),
    });
  }
  cachedDefaultUser = user;
  return user;
}

export async function requireAuth(req, res, next) {
  const token = req.cookies?.token || req.headers.authorization?.split(' ')[1];

  if (token) {
    try {
      const { sub } = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(sub);
      if (user) {
        req.user = user;
        return next();
      }
    } catch {
      // Fall through to default user if token expired or invalid
    }
  }

  // Direct access: default to primary user without requiring manual login
  try {
    req.user = await getDefaultUser();
    next();
  } catch (err) {
    next(err);
  }
}
