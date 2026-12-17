const supabase = require('../lib/supabase');
const { HttpError } = require('../utils/httpError');
const asyncHandler = require('../utils/asyncHandler');

const verifyToken = asyncHandler(async (req, res, next) => {
  if (req.user) return next();

  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) throw new HttpError(401, 'Missing or invalid token');

  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data || !data.user) throw new HttpError(401, 'Missing or invalid token');

  const user = data.user;

  let role = user.app_metadata && user.app_metadata.role;
  if (!role) {
    const { data: profile } = await supabase
      .from('profiles').select('role').eq('id', user.id).maybeSingle();
    role = profile ? profile.role : undefined;
  }

  req.user = { id: user.id, email: user.email, role };
  next();
});

function requireRole(...allowed) {
  return (req, res, next) => {
    if (!req.user) return next(new HttpError(401, 'Missing or invalid token'));
    if (!allowed.includes(req.user.role)) {
      return next(new HttpError(403, 'Role not allowed'));
    }
    next();
  };
}

module.exports = {
  verifyToken,
  requireAuth: verifyToken,
  requireRole,
  requireOrganizer: requireRole('organizer'),
  requireAttendee: requireRole('attendee'),
};
