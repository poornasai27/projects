import jwt from 'jsonwebtoken';
import { z } from 'zod';
import User from '../models/User.js';

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const cookieOptions = {
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

export async function login(req, res) {
  const { email, password } = loginSchema.parse(req.body);

  // passwordHash is select:false, so request it explicitly
  const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');
  const valid = user && (await user.verifyPassword(password));
  if (!valid) return res.status(401).json({ message: 'Invalid email or password' });

  const token = jwt.sign({ sub: user._id.toString() }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

  res.cookie('token', token, cookieOptions);
  res.json({ user });
}

export function logout(_req, res) {
  res.clearCookie('token', { httpOnly: true, sameSite: 'lax', secure: cookieOptions.secure });
  res.json({ message: 'Logged out' });
}

export function me(req, res) {
  res.json({ user: req.user });
}
