import * as tripService from '../services/tripService.js';
import * as participantService from '../services/participantService.js';
import * as expenseService from '../services/expenseService.js';

export async function seedSampleTrip(req, res, next) {
  try {
    const trip = await tripService.createTrip('The Arunachal Trip', 'Arunachal Pradesh');

    const aarav = await participantService.addParticipant(trip.id, 'Aarav');
    const bhavya = await participantService.addParticipant(trip.id, 'Bhavya');
    const charan = await participantService.addParticipant(trip.id, 'Charan');
    const diya = await participantService.addParticipant(trip.id, 'Diya');

    await expenseService.addExpense(trip.id, {
      description: 'Tawang Roadside Momos',
      payer_id: aarav.id,
      total_amount: 400,
      split_type: 'equal',
      expense_date: '2026-12-01',
    });

    await expenseService.addExpense(trip.id, {
      description: 'Shared Sumo Cab',
      payer_id: bhavya.id,
      total_amount: 900,
      split_type: 'subset',
      participant_ids: [bhavya.id, charan.id, diya.id],
      expense_date: '2026-12-02',
    });

    await expenseService.addExpense(trip.id, {
      description: 'Bomdila Restaurant',
      payer_id: charan.id,
      total_amount: 1110,
      split_type: 'itemized',
      expense_date: '2026-12-03',
      items: [
        {
          item_name: 'Thukpa',
          base_amount: 600,
          tax_rate: 5,
          participant_ids: [aarav.id, bhavya.id, charan.id],
        },
        {
          item_name: 'Special Platter',
          base_amount: 400,
          tax_rate: 18,
          participant_ids: [diya.id],
        },
        {
          item_name: 'Bottled Water',
          base_amount: 8,
          tax_rate: 0,
          participant_ids: [aarav.id, bhavya.id, charan.id, diya.id],
        },
      ],
    });

    res.status(201).json({
      message: 'Sample Arunachal trip loaded successfully',
      trip,
    });
  } catch (err) {
    next(err);
  }
}
