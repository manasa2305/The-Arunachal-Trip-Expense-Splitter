-- Seed data: Sample trip worked example from the recruitment PDF
-- This seed file populates the exact sample data for verification

-- Create the sample trip
INSERT INTO trips (name, destination) VALUES ('Arunachal Adventure', 'Arunachal Pradesh')
ON CONFLICT DO NOTHING;

-- Seed participants, expenses, and shares will be handled by the backend
-- seed API endpoint to ensure proper ID references and paise calculations.
-- See: POST /api/trips/seed-sample
