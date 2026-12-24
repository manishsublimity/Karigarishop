import User from '../models/User.js';
import { ApiError, asyncHandler } from '../middleware/error.js';

const sendAuth = (res, user, status = 200) => res.status(status).json({ token: user.signToken(), user: user.toPublic() });

// POST /api/auth/register
export const register = asyncHandler(async (req, res) => {
  const { name, email, password, phone } = req.body;
  if (!name || !email || !password) throw new ApiError(400, 'Name, email and password are required');
  if (await User.exists({ email: email.toLowerCase() })) throw new ApiError(400, 'Email already registered');

  // role is never taken from the request body; admins are created via `npm run create-admin`
  const user = await User.create({ name, email, password, phone });
  sendAuth(res, user, 201);
});

// POST /api/auth/login
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) throw new ApiError(400, 'Email and password are required');

  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
  if (!user || !(await user.matchPassword(password))) throw new ApiError(401, 'Invalid email or password');
  if (user.active === false) throw new ApiError(403, 'This account has been deactivated. Please contact the store owner.');
  sendAuth(res, user);
});

// GET /api/auth/me
export const me = asyncHandler(async (req, res) => {
  res.json({ user: req.user.toPublic() });
});
