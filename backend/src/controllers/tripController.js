import * as tripService from '../services/tripService.js';

export async function getTrips(req, res, next) {
  try {
    const userId = req.scopeToUser && req.user ? req.user.id : null;
    const trips = await tripService.getAllTrips(userId);
    res.json({ trips });
  } catch (err) {
    next(err);
  }
}

export async function getTrip(req, res, next) {
  try {
    const trip = await tripService.getTripById(req.params.tripId);
    if (!trip) {
      return res.status(404).json({ error: 'Trip not found' });
    }
    res.json({ trip });
  } catch (err) {
    next(err);
  }
}

export async function createTrip(req, res, next) {
  try {
    const { name, destination } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Trip name is required' });
    }

    const trip = await tripService.createTrip(name, destination);

    if (req.user) {
      await tripService.linkCreatorToTrip(trip.id, req.user.id, req.user.full_name);
    }

    res.status(201).json({ trip });
  } catch (err) {
    next(err);
  }
}

export async function updateTrip(req, res, next) {
  try {
    const { name, destination } = req.body;
    const trip = await tripService.updateTrip(req.params.tripId, name, destination);
    res.json({ trip });
  } catch (err) {
    next(err);
  }
}

export async function deleteTrip(req, res, next) {
  try {
    const trip = await tripService.deleteTrip(req.params.tripId);
    res.json({ message: 'Trip deleted successfully', trip });
  } catch (err) {
    next(err);
  }
}
