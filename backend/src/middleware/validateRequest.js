export function validateRequired(fields) {
  return (req, res, next) => {
    const missing = fields.filter((field) => {
      const value = req.body[field];
      return value === undefined || value === null || value === '';
    });

    if (missing.length > 0) {
      return res.status(400).json({
        error: 'Missing required fields',
        fields: missing,
      });
    }
    next();
  };
}

export function validatePositiveAmount(field) {
  return (req, res, next) => {
    const value = req.body[field];
    if (value !== undefined && (typeof value !== 'number' || value <= 0)) {
      return res.status(400).json({
        error: `${field} must be a positive number`,
      });
    }
    next();
  };
}
