import 'dotenv/config';
import mongoose from 'mongoose';
import User from '../src/models/User.js';
import { connectDB } from '../src/config/db.js';

const accounts = [
  { name: process.env.USER_1_NAME, email: process.env.USER_1_EMAIL, password: process.env.USER_1_PASSWORD, role: 'owner' },
  { name: process.env.USER_2_NAME, email: process.env.USER_2_EMAIL, password: process.env.USER_2_PASSWORD, role: 'trader' },
];

await connectDB();

for (const acc of accounts) {
  if (!acc.email || !acc.password || !acc.name) {
    console.warn('Skipping an account because its USER_* values are incomplete');
    continue;
  }
  const exists = await User.findOne({ email: acc.email.toLowerCase() });
  if (exists) {
    console.log(`Already exists: ${acc.email}`);
    continue;
  }
  await User.create({
    name: acc.name,
    email: acc.email,
    role: acc.role,
    passwordHash: await User.hashPassword(acc.password),
  });
  console.log(`Created: ${acc.email}`);
}

await mongoose.disconnect();
process.exit(0);
