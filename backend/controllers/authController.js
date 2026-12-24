import User from '../models/User.js';
import { ApiError, asyncHandler } from '../middleware/error.js';

const text = (v) => (typeof v === 'string' ? v.trim() : '');

const sendAuth = (res, user, status = 200) => res.status(status).json({ token: user.signToken(), user: user.toPublic() });

// POST /api/auth/register
export const register = asyncHandler(async (req, res) => {
  const { password } = req.body;
  const name = text(req.body.name).slice(0, 80);
  const email = text(req.body.email).toLowerCase();
  const phone = text(req.body.phone).replace(/[\s-]/g, '').replace(/^(\+?91|0)(?=\d{10}$)/, '');
  if (!name || !email || !password) throw new ApiError(400, 'Name, email and password are required');
  if (typeof password !== 'string' || password.length < 8) throw new ApiError(400, 'Password must be at least 8 characters');
  if (phone && !/^[6-9]\d{9}$/.test(phone)) throw new ApiError(400, 'Enter a valid 10-digit mobile number');
  if (await User.exists({ email })) throw new ApiError(400, 'Email already registered');

  // role is never taken from the request body; admins are created via `npm run create-admin`
  const user = await User.create({ name, email, password, phone });
  sendAuth(res, user, 201);
});

// POST /api/auth/login
export const login = asyncHandler(async (req, res) => {
  const { password } = req.body;
  const email = text(req.body.email).toLowerCase();
  if (!email || !password || typeof password !== 'string') throw new ApiError(400, 'Email and password are required');

  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.matchPassword(password))) throw new ApiError(401, 'Invalid email or password');
  if (user.active === false) throw new ApiError(403, 'This account has been deactivated. Please contact the store owner.');
  sendAuth(res, user);
});

// GET /api/auth/me
export const me = asyncHandler(async (req, res) => {
  res.json({ user: req.user.toPublic() });
});
