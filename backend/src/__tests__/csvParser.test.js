const { parseCsv } = require('../services/csvParser.service');

describe('csvParser.service', () => {
  test('parses a well-formed CSV with headers', () => {
    const csv = 'name,email\nJohn Doe,john@example.com\nJane Doe,jane@example.com';
    const { rows, headers } = parseCsv(csv);
    expect(headers).toEqual(['name', 'email']);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toEqual({ name: 'John Doe', email: 'john@example.com' });
  });

  test('drops fully blank rows', () => {
    const csv = 'name,email\nJohn Doe,john@example.com\n,\n';
    const { rows } = parseCsv(csv);
    expect(rows).toHaveLength(1);
  });

  test('handles arbitrary / unexpected column names (Facebook-style export)', () => {
    const csv =
      'full_name,email_address,phone_number,campaign_name\n' +
      'Rahul Mehta,rahul@example.com,9998887771,Summer Sale Leads';
    const { rows, headers } = parseCsv(csv);
    expect(headers).toContain('full_name');
    expect(rows[0].campaign_name).toBe('Summer Sale Leads');
  });

  test('does not throw on empty CSV, returns zero rows', () => {
    const { rows } = parseCsv('');
    expect(rows).toHaveLength(0);
  });
});
