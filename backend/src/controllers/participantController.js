import * as participantService from '../services/participantService.js';
import * as tripService from '../services/tripService.js';

export async function getParticipants(req, res, next) {
  try {
    const trip = await tripService.getTripById(req.params.tripId);
    if (!trip) {
      return res.status(404).json({ error: 'Trip not found' });
    }

    const participants = await participantService.getParticipantsByTrip(req.params.tripId);
    res.json({ participants });
  } catch (err) {
    next(err);
  }
}

export async function addParticipant(req, res, next) {
  try {
    const trip = await tripService.getTripById(req.params.tripId);
    if (!trip) {
      return res.status(404).json({ error: 'Trip not found' });
    }

    const { name } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Participant name is required' });
    }

    const participant = await participantService.addParticipant(req.params.tripId, name);
    res.status(201).json({ participant });
  } catch (err) {
    next(err);
  }
}

export async function removeParticipant(req, res, next) {
  try {
    const participant = await participantService.removeParticipant(req.params.participantId);
    res.json({ message: 'Participant removed successfully', participant });
  } catch (err) {
    next(err);
  }
}
