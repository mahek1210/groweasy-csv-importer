const { sanitizeRecord } = require('../services/recordValidator');

describe('recordValidator.sanitizeRecord', () => {
  test('fills every schema field, defaulting missing ones to empty string', () => {
    const record = sanitizeRecord({ name: 'John Doe', email: 'john@example.com' });
    expect(record.name).toBe('John Doe');
    expect(record.company).toBe('');
    expect(Object.keys(record)).toEqual(
      expect.arrayContaining([
        'created_at', 'name', 'email', 'country_code', 'mobile_without_country_code',
        'company', 'city', 'state', 'country', 'lead_owner', 'crm_status', 'crm_note',
        'data_source', 'possession_time', 'description',
      ])
    );
  });

  test('blanks out an invalid crm_status instead of passing it through', () => {
    const record = sanitizeRecord({ crm_status: 'INTERESTED_MAYBE' });
    expect(record.crm_status).toBe('');
  });

  test('keeps a valid crm_status', () => {
    const record = sanitizeRecord({ crm_status: 'SALE_DONE' });
    expect(record.crm_status).toBe('SALE_DONE');
  });

  test('blanks out an invalid data_source', () => {
    const record = sanitizeRecord({ data_source: 'random_campaign_xyz' });
    expect(record.data_source).toBe('');
  });

  test('blanks out an unparseable created_at', () => {
    const record = sanitizeRecord({ created_at: 'not-a-date' });
    expect(record.created_at).toBe('');
  });

  test('keeps a valid created_at', () => {
    const record = sanitizeRecord({ created_at: '2026-05-13 14:20:48' });
    expect(record.created_at).toBe('2026-05-13 14:20:48');
    expect(Number.isNaN(new Date(record.created_at).getTime())).toBe(false);
  });

  test('escapes raw newlines so the record stays a single CSV row', () => {
    const record = sanitizeRecord({ crm_note: 'Line one\nLine two' });
    expect(record.crm_note).toBe('Line one\\nLine two');
  });
});
