import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import { initializeDatabase } from '../src/config/initDb.js';

let tripId;
let participants = {};
let expenseIds = [];

beforeAll(async () => {
  await initializeDatabase();
});

describe('Health Check', () => {
  it('GET /api/health returns ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.timestamp).toBeDefined();
  });
});

describe('Trip CRUD', () => {
  it('POST /api/trips creates a new trip', async () => {
    const res = await request(app)
      .post('/api/trips')
      .send({ name: 'Test Trip', destination: 'Test Location' });

    expect(res.status).toBe(201);
    expect(res.body.trip.name).toBe('Test Trip');
    expect(res.body.trip.destination).toBe('Test Location');
    tripId = res.body.trip.id;
  });

  it('POST /api/trips returns 400 for empty name', async () => {
    const res = await request(app)
      .post('/api/trips')
      .send({ name: '', destination: 'Somewhere' });

    expect(res.status).toBe(400);
  });

  it('GET /api/trips lists all trips', async () => {
    const res = await request(app).get('/api/trips');
    expect(res.status).toBe(200);
    expect(res.body.trips).toBeInstanceOf(Array);
    expect(res.body.trips.length).toBeGreaterThan(0);
  });

  it('GET /api/trips/:tripId returns a specific trip', async () => {
    const res = await request(app).get(`/api/trips/${tripId}`);
    expect(res.status).toBe(200);
    expect(res.body.trip.id).toBe(tripId);
    expect(res.body.trip.name).toBe('Test Trip');
  });

  it('GET /api/trips/999999 returns 404', async () => {
    const res = await request(app).get('/api/trips/999999');
    expect(res.status).toBe(404);
  });

  it('PUT /api/trips/:tripId updates a trip', async () => {
    const res = await request(app)
      .put(`/api/trips/${tripId}`)
      .send({ name: 'Arunachal Adventure', destination: 'Arunachal Pradesh' });

    expect(res.status).toBe(200);
    expect(res.body.trip.name).toBe('Arunachal Adventure');
    expect(res.body.trip.destination).toBe('Arunachal Pradesh');
  });
});

describe('Participant Management', () => {
  it('POST adds participants', async () => {
    for (const name of ['Aarav', 'Bhavya', 'Charan', 'Diya']) {
      const res = await request(app)
        .post(`/api/trips/${tripId}/participants`)
        .send({ name });

      expect(res.status).toBe(201);
      expect(res.body.participant.name).toBe(name);
      participants[name] = res.body.participant.id;
    }
  });

  it('GET lists participants', async () => {
    const res = await request(app).get(`/api/trips/${tripId}/participants`);
    expect(res.status).toBe(200);
    expect(res.body.participants).toHaveLength(4);
  });

  it('POST returns 409 for duplicate name (case-insensitive)', async () => {
    const res = await request(app)
      .post(`/api/trips/${tripId}/participants`)
      .send({ name: 'aarav' });

    expect(res.status).toBe(409);
  });

  it('POST returns 400 for empty name', async () => {
    const res = await request(app)
      .post(`/api/trips/${tripId}/participants`)
      .send({ name: '   ' });

    expect(res.status).toBe(400);
  });
});

describe('Expense 1: Equal Split (Tawang Roadside Momos)', () => {
  it('POST creates equal-split expense', async () => {
    const res = await request(app)
      .post(`/api/trips/${tripId}/expenses`)
      .send({
        description: 'Tawang Roadside Momos',
        payer_id: participants['Aarav'],
        total_amount: 400,
        split_type: 'equal',
        expense_date: '2026-12-01',
      });

    expect(res.status).toBe(201);
    expect(res.body.expense.total_amount_paise).toBe(40000);
    expect(res.body.expense.split_type).toBe('equal');
    expect(res.body.expense.payer_name).toBe('Aarav');

    const shares = res.body.expense.shares;
    expect(shares).toHaveLength(4);
    for (const s of shares) {
      expect(s.share_amount_paise).toBe(10000);
    }

    expenseIds.push(res.body.expense.id);
  });
});

describe('Expense 2: Subset Split (Shared Sumo Cab)', () => {
  it('POST creates subset-split expense', async () => {
    const res = await request(app)
      .post(`/api/trips/${tripId}/expenses`)
      .send({
        description: 'Shared Sumo Cab',
        payer_id: participants['Bhavya'],
        total_amount: 900,
        split_type: 'subset',
        expense_date: '2026-12-02',
        participant_ids: [participants['Bhavya'], participants['Charan'], participants['Diya']],
      });

    expect(res.status).toBe(201);
    expect(res.body.expense.total_amount_paise).toBe(90000);
    expect(res.body.expense.split_type).toBe('subset');

    const shares = res.body.expense.shares;
    const aaravShare = shares.find(s => s.participant_name === 'Aarav');
    expect(aaravShare.share_amount_paise).toBe(0);

    const bhavyaShare = shares.find(s => s.participant_name === 'Bhavya');
    expect(bhavyaShare.share_amount_paise).toBe(30000);

    expenseIds.push(res.body.expense.id);
  });
});

describe('Expense 3: Itemized Split (Bomdila Restaurant)', () => {
  it('POST creates itemized expense with GST', async () => {
    const res = await request(app)
      .post(`/api/trips/${tripId}/expenses`)
      .send({
        description: 'Bomdila Restaurant',
        payer_id: participants['Charan'],
        total_amount: 1110,
        split_type: 'itemized',
        expense_date: '2026-12-03',
        items: [
          {
            item_name: 'Thukpa',
            base_amount: 600,
            tax_rate: 5,
            participant_ids: [participants['Aarav'], participants['Bhavya'], participants['Charan']],
          },
          {
            item_name: 'Special Platter',
            base_amount: 400,
            tax_rate: 18,
            participant_ids: [participants['Diya']],
          },
          {
            item_name: 'Bottled Water',
            base_amount: 8,
            tax_rate: 0,
            participant_ids: [
              participants['Aarav'],
              participants['Bhavya'],
              participants['Charan'],
              participants['Diya'],
            ],
          },
        ],
      });

    expect(res.status).toBe(201);
    expect(res.body.expense.split_type).toBe('itemized');
    expect(res.body.expense.total_amount_paise).toBe(111000);

    const shares = res.body.expense.shares;
    const aaravShare = shares.find(s => s.participant_name === 'Aarav');
    const bhavyaShare = shares.find(s => s.participant_name === 'Bhavya');
    const charanShare = shares.find(s => s.participant_name === 'Charan');
    const diyaShare = shares.find(s => s.participant_name === 'Diya');

    expect(aaravShare.share_amount_paise).toBe(21200);
    expect(bhavyaShare.share_amount_paise).toBe(21200);
    expect(charanShare.share_amount_paise).toBe(21200);
    expect(diyaShare.share_amount_paise).toBe(47400);

    expenseIds.push(res.body.expense.id);
  });
});

describe('Balances — PDF Verification', () => {
  it('GET returns correct balances matching the PDF', async () => {
    const res = await request(app).get(`/api/trips/${tripId}/balances`);
    expect(res.status).toBe(200);

    expect(res.body.total_expense_paise).toBe(241000);
    expect(res.body.expense_count).toBe(3);

    const { balances } = res.body;
    expect(balances).toHaveLength(4);

    const aarav = balances.find(b => b.participant_name === 'Aarav');
    expect(aarav.total_paid_paise).toBe(40000);
    expect(aarav.total_share_paise).toBe(31200);
    expect(aarav.net_balance_paise).toBe(8800);
    expect(aarav.status).toBe('gets_back');

    const bhavya = balances.find(b => b.participant_name === 'Bhavya');
    expect(bhavya.total_paid_paise).toBe(90000);
    expect(bhavya.total_share_paise).toBe(61200);
    expect(bhavya.net_balance_paise).toBe(28800);
    expect(bhavya.status).toBe('gets_back');

    const charan = balances.find(b => b.participant_name === 'Charan');
    expect(charan.total_paid_paise).toBe(111000);
    expect(charan.total_share_paise).toBe(61200);
    expect(charan.net_balance_paise).toBe(49800);
    expect(charan.status).toBe('gets_back');

    const diya = balances.find(b => b.participant_name === 'Diya');
    expect(diya.total_paid_paise).toBe(0);
    expect(diya.total_share_paise).toBe(87400);
    expect(diya.net_balance_paise).toBe(-87400);
    expect(diya.status).toBe('owes');
  });
});

describe('Settlement Suggestions — PDF Verification', () => {
  it('GET returns minimum 3 transfers', async () => {
    const res = await request(app).get(`/api/settlements/${tripId}/suggestions`);
    expect(res.status).toBe(200);

    expect(res.body.transfer_count).toBe(3);
    expect(res.body.total_settled_paise).toBe(87400);

    const { transfers } = res.body;
    expect(transfers).toHaveLength(3);

    for (const t of transfers) {
      expect(t.from_name).toBe('Diya');
    }

    const toCharan = transfers.find(t => t.to_name === 'Charan');
    expect(toCharan.amount_paise).toBe(49800);

    const toBhavya = transfers.find(t => t.to_name === 'Bhavya');
    expect(toBhavya.amount_paise).toBe(28800);

    const toAarav = transfers.find(t => t.to_name === 'Aarav');
    expect(toAarav.amount_paise).toBe(8800);
  });
});

describe('Settlement Recording & Payments', () => {
  let settlementId;

  it('POST records a settlement', async () => {
    const res = await request(app)
      .post(`/api/settlements/${tripId}`)
      .send({
        payer_id: participants['Diya'],
        receiver_id: participants['Charan'],
        amount_paise: 49800,
      });

    expect(res.status).toBe(201);
    expect(res.body.settlement.amount_paise).toBe(49800);
    expect(res.body.settlement.status).toBe('pending');
    settlementId = res.body.settlement.id;
  });

  it('POST records a partial payment', async () => {
    const res = await request(app)
      .post(`/api/settlements/${tripId}/payments/${settlementId}`)
      .send({ amount_paise: 20000, note: 'Cash payment' });

    expect(res.status).toBe(201);
    expect(res.body.settlement_status).toBe('partial');
    expect(res.body.total_paid_paise).toBe(20000);
    expect(res.body.remaining_paise).toBe(29800);
  });

  it('POST completes the settlement', async () => {
    const res = await request(app)
      .post(`/api/settlements/${tripId}/payments/${settlementId}`)
      .send({ amount_paise: 29800, note: 'UPI transfer' });

    expect(res.status).toBe(201);
    expect(res.body.settlement_status).toBe('paid');
    expect(res.body.remaining_paise).toBe(0);
  });

  it('POST prevents overpayment', async () => {
    const res = await request(app)
      .post(`/api/settlements/${tripId}/payments/${settlementId}`)
      .send({ amount_paise: 100 });

    expect(res.status).toBe(400);
    expect(res.body.error).toContain('exceeds remaining');
  });

  it('POST returns 400 for same payer and receiver', async () => {
    const res = await request(app)
      .post(`/api/settlements/${tripId}`)
      .send({
        payer_id: participants['Diya'],
        receiver_id: participants['Diya'],
        amount_paise: 1000,
      });

    expect(res.status).toBe(400);
  });

  it('GET lists settlements with payment history', async () => {
    const res = await request(app).get(`/api/settlements/${tripId}`);
    expect(res.status).toBe(200);

    const { settlements } = res.body;
    expect(settlements.length).toBeGreaterThan(0);

    const settlement = settlements.find(s => s.id === settlementId);
    expect(settlement.status).toBe('paid');
    expect(settlement.payments).toHaveLength(2);
  });
});

describe('Expense Validation', () => {
  it('POST returns 400 for missing description', async () => {
    const res = await request(app)
      .post(`/api/trips/${tripId}/expenses`)
      .send({
        payer_id: participants['Aarav'],
        total_amount: 100,
        split_type: 'equal',
      });

    expect(res.status).toBe(400);
  });

  it('POST returns 400 for invalid split type', async () => {
    const res = await request(app)
      .post(`/api/trips/${tripId}/expenses`)
      .send({
        description: 'Test',
        payer_id: participants['Aarav'],
        total_amount: 100,
        split_type: 'invalid',
      });

    expect(res.status).toBe(400);
  });

  it('POST returns 400 for negative amount', async () => {
    const res = await request(app)
      .post(`/api/trips/${tripId}/expenses`)
      .send({
        description: 'Test',
        payer_id: participants['Aarav'],
        total_amount: -50,
        split_type: 'equal',
      });

    expect(res.status).toBe(400);
  });
});

describe('Expense Update & Delete', () => {
  it('PUT updates an expense', async () => {
    const res = await request(app)
      .put(`/api/trips/${tripId}/expenses/${expenseIds[0]}`)
      .send({
        description: 'Tawang Momos (Updated)',
        payer_id: participants['Aarav'],
        total_amount: 400,
        split_type: 'equal',
        expense_date: '2026-12-01',
      });

    expect(res.status).toBe(200);
    expect(res.body.expense.description).toBe('Tawang Momos (Updated)');
  });

  it('DELETE removes an expense', async () => {
    const addRes = await request(app)
      .post(`/api/trips/${tripId}/expenses`)
      .send({
        description: 'Temporary Expense',
        payer_id: participants['Aarav'],
        total_amount: 50,
        split_type: 'equal',
        expense_date: '2026-12-04',
      });

    const tempId = addRes.body.expense.id;

    const delRes = await request(app)
      .delete(`/api/trips/${tripId}/expenses/${tempId}`);

    expect(delRes.status).toBe(200);
  });
});

describe('Participant Removal', () => {
  it('DELETE returns 400 for participant with expenses', async () => {
    const res = await request(app)
      .delete(`/api/trips/${tripId}/participants/${participants['Aarav']}`);

    expect(res.status).toBe(400);
    expect(res.body.error).toContain('existing expenses');
  });
});

describe('Trip Deletion (Cleanup)', () => {
  it('DELETE removes the trip and cascades', async () => {
    const res = await request(app).delete(`/api/trips/${tripId}`);
    expect(res.status).toBe(200);
  });

  it('GET confirms trip is gone', async () => {
    const res = await request(app).get(`/api/trips/${tripId}`);
    expect(res.status).toBe(404);
  });
});

describe('Sample Trip Seeder', () => {
  it('POST /api/trips/seed-sample creates the PDF example', async () => {
    const res = await request(app).post('/api/trips/seed-sample');
    expect(res.status).toBe(201);
    expect(res.body.trip.name).toBe('Arunachal Adventure');

    const seedTripId = res.body.trip.id;

    const balRes = await request(app).get(`/api/trips/${seedTripId}/balances`);
    expect(balRes.body.total_expense_paise).toBe(241000);
    expect(balRes.body.expense_count).toBe(3);
    expect(balRes.body.balances).toHaveLength(4);

    const diya = balRes.body.balances.find(b => b.participant_name === 'Diya');
    expect(diya.net_balance_paise).toBe(-87400);

    await request(app).delete(`/api/trips/${seedTripId}`);
  });
});
