import { query } from '../config/database.js';

export function requireTripMembership(req, res, next) {
  if (!req.user) {
    return next();
  }

  const tripId = req.params.tripId;
  if (!tripId) {
    return next();
  }

  query(
    `SELECT 1 FROM participants p
     JOIN user_participants up ON up.participant_id = p.id
     WHERE p.trip_id = $1 AND up.user_id = $2`,
    [tripId, req.user.id]
  )
    .then((result) => {
      if (result.rows.length === 0) {
        return res.status(403).json({ error: 'You are not a member of this trip' });
      }
      next();
    })
    .catch(next);
}

export function scopeTripsToUser(req, res, next) {
  if (req.user) {
    req.scopeToUser = true;
  }
  next();
}
