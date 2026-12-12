import * as expenseService from '../services/expenseService.js';
import * as tripService from '../services/tripService.js';

export async function getExpenses(req, res, next) {
  try {
    const trip = await tripService.getTripById(req.params.tripId);
    if (!trip) {
      return res.status(404).json({ error: 'Trip not found' });
    }

    const expenses = await expenseService.getExpensesByTrip(req.params.tripId);
    res.json({ expenses });
  } catch (err) {
    next(err);
  }
}

export async function getExpense(req, res, next) {
  try {
    const expense = await expenseService.getExpenseById(req.params.expenseId);
    if (!expense) {
      return res.status(404).json({ error: 'Expense not found' });
    }
    res.json({ expense });
  } catch (err) {
    next(err);
  }
}

export async function addExpense(req, res, next) {
  try {
    const trip = await tripService.getTripById(req.params.tripId);
    if (!trip) {
      return res.status(404).json({ error: 'Trip not found' });
    }

    const expense = await expenseService.addExpense(req.params.tripId, req.body);
    res.status(201).json({ expense });
  } catch (err) {
    next(err);
  }
}

export async function updateExpense(req, res, next) {
  try {
    const expense = await expenseService.updateExpense(
      req.params.tripId,
      req.params.expenseId,
      req.body
    );
    res.json({ expense });
  } catch (err) {
    next(err);
  }
}

export async function deleteExpense(req, res, next) {
  try {
    const expense = await expenseService.deleteExpense(req.params.expenseId);
    res.json({ message: 'Expense deleted successfully', expense });
  } catch (err) {
    next(err);
  }
}
