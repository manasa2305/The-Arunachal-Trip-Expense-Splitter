import * as settlementService from '../services/settlementService.js';
import * as tripService from '../services/tripService.js';

export async function getSettlements(req, res, next) {
  try {
    const trip = await tripService.getTripById(req.params.tripId);
    if (!trip) {
      return res.status(404).json({ error: 'Trip not found' });
    }

    const settlements = await settlementService.getSettlementsByTrip(req.params.tripId);
    res.json({ settlements });
  } catch (err) {
    next(err);
  }
}

export async function getSuggestions(req, res, next) {
  try {
    const trip = await tripService.getTripById(req.params.tripId);
    if (!trip) {
      return res.status(404).json({ error: 'Trip not found' });
    }

    const suggestions = await settlementService.getSettlementSuggestions(req.params.tripId);
    res.json(suggestions);
  } catch (err) {
    next(err);
  }
}

export async function recordSettlement(req, res, next) {
  try {
    const trip = await tripService.getTripById(req.params.tripId);
    if (!trip) {
      return res.status(404).json({ error: 'Trip not found' });
    }

    const settlement = await settlementService.recordSettlement(req.params.tripId, req.body);
    res.status(201).json({ settlement });
  } catch (err) {
    next(err);
  }
}

export async function recordPayment(req, res, next) {
  try {
    const result = await settlementService.recordPayment(req.params.settlementId, req.body);
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
}
