jest.mock('../providers', () => ({
  complete: jest.fn().mockResolvedValue(
    JSON.stringify({
      records: [
        {
          row_index: 0,
          created_at: '2026-05-13 14:20:48',
          name: 'John Doe',
          email: 'john.doe@example.com',
          country_code: '+91',
          mobile_without_country_code: '9876543210',
          company: 'GrowEasy',
          city: 'Mumbai',
          state: 'Maharashtra',
          country: 'India',
          lead_owner: 'test@gmail.com',
          crm_status: 'GOOD_LEAD_FOLLOW_UP',
          crm_note: 'Client is asking to reschedule demo',
          data_source: '',
          possession_time: '',
          description: '',
        },
      ],
      skipped: [],
    })
  ),
}));

const request = require('supertest');
const app = require('../app');

describe('POST /api/csv/process', () => {
  test('rejects requests with no file attached', async () => {
    const res = await request(app).post('/api/csv/process');
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/No CSV file/);
  });

  test('rejects non-csv files', async () => {
    const res = await request(app)
      .post('/api/csv/process')
      .attach('file', Buffer.from('not a csv'), { filename: 'notes.txt', contentType: 'text/plain' });
    expect(res.status).toBe(400);
  });

  test('processes a valid CSV and returns structured CRM records', async () => {
    const csv =
      'created_at,name,email,country_code,mobile_without_country_code,company,city,state,country,lead_owner,crm_status,crm_note,data_source,possession_time,description\n' +
      '2026-05-13 14:20:48,John Doe,john.doe@example.com,+91,9876543210,GrowEasy,Mumbai,Maharashtra,India,test@gmail.com,GOOD_LEAD_FOLLOW_UP,Client is asking to reschedule demo,,,';

    const res = await request(app)
      .post('/api/csv/process')
      .attach('file', Buffer.from(csv), { filename: 'leads.csv', contentType: 'text/csv' });

    expect(res.status).toBe(200);
    expect(res.body.totalImported).toBe(1);
    expect(res.body.records[0].email).toBe('john.doe@example.com');
    expect(res.body.records[0].crm_status).toBe('GOOD_LEAD_FOLLOW_UP');
    expect(typeof res.body.processingTimeMs).toBe('number');
    expect(res.body.processingTimeMs).toBeGreaterThanOrEqual(0);
  });
});
