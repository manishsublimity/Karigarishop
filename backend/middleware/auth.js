import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { ApiError, asyncHandler } from './error.js';

export const protect = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) throw new ApiError(401, 'Not authorized, please login');

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    throw new ApiError(401, 'Session expired, please login again');
  }

  const user = await User.findById(decoded.id);
  if (!user) throw new ApiError(401, 'User no longer exists');
  if (user.active === false) throw new ApiError(403, 'This account has been deactivated');
  req.user = user;
  next();
});

// Attaches req.user if a valid token is present, but never blocks the request.
export const optionalAuth = async (req, res, next) => {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) {
    try {
      const { id } = jwt.verify(header.slice(7), process.env.JWT_SECRET);
      const user = await User.findById(id);
      if (user && user.active !== false) req.user = user;
    } catch {
      /* ignore invalid token on public routes */
    }
  }
  next();
};

/** Allow only the given roles, e.g. allow('admin', 'tailor'). Use after `protect`. */
export const allow =
  (...roles) =>
  (req, res, next) => {
    if (roles.includes(req.user?.role)) return next();
    next(new ApiError(403, 'You do not have access to this'));
  };

// admin panel: the owner and managers
export const admin = allow('admin', 'manager');
// owner-only: team & logins, store settings, branding, SEO
export const owner = allow('admin');
