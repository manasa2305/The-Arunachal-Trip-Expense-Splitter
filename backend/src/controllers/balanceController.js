import * as balanceService from '../services/balanceService.js';
import * as tripService from '../services/tripService.js';

export async function getBalances(req, res, next) {
  try {
    const trip = await tripService.getTripById(req.params.tripId);
    if (!trip) {
      return res.status(404).json({ error: 'Trip not found' });
    }

    const balances = await balanceService.getTripBalances(req.params.tripId);
    res.json(balances);
  } catch (err) {
    next(err);
  }
}
