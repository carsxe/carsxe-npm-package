jest.mock('node-fetch', () => ({
  __esModule: true,
  default: jest.fn(),
}));

import fetch from 'node-fetch';
import CarsXE from '../index';

const mockedFetch = fetch as unknown as jest.Mock;

function jsonResponse(body: unknown = { success: true }) {
  return Promise.resolve({
    json: () => Promise.resolve(body),
    text: () => Promise.resolve('vin,hasRecalls\n'),
  });
}

describe('CarsXE new endpoints', () => {
  const carsxe = new CarsXE('TEST_KEY');

  beforeEach(() => {
    mockedFetch.mockReset();
    mockedFetch.mockImplementation(() => jsonResponse());
  });

  function lastUrl(): string {
    return mockedFetch.mock.calls[0][0];
  }

  it('recallsYmm / recallsByYmm GET /v1/recalls-ymm', async () => {
    await carsxe.recallsYmm({ year: '2023', make: 'Toyota', model: 'Camry' });
    expect(lastUrl()).toContain('https://api.carsxe.com/v1/recalls-ymm');
    expect(lastUrl()).toContain('key=TEST_KEY');
    expect(lastUrl()).toContain('source=npm');
    expect(lastUrl()).toContain('year=2023');
    expect(lastUrl()).toContain('make=Toyota');
    expect(lastUrl()).toContain('model=Camry');

    mockedFetch.mockClear();
    await carsxe.recallsByYmm({ year: '2019', make: 'Honda', model: 'Civic' });
    expect(lastUrl()).toContain('/v1/recalls-ymm');
    expect(lastUrl()).toContain('make=Honda');
  });

  it('recallsBatchSubmit POST /v1/recalls-batch/submit', async () => {
    await carsxe.recallsBatchSubmit({
      vins: ['1HGBH41JXMN109186'],
      webhookUrl: 'https://example.com/hook',
    });
    expect(lastUrl()).toContain('https://api.carsxe.com/v1/recalls-batch/submit');
    expect(lastUrl()).toContain('key=TEST_KEY');
    expect(lastUrl()).toContain('source=npm');
    const init = mockedFetch.mock.calls[0][1];
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body)).toEqual({
      vins: ['1HGBH41JXMN109186'],
      webhookUrl: 'https://example.com/hook',
    });
  });

  it('recallsBatch status / results / download use batchId', async () => {
    await carsxe.recallsBatchStatus({ batchId: 'brb_test' });
    expect(lastUrl()).toContain('/v1/recalls-batch/status');
    expect(lastUrl()).toContain('batchId=brb_test');

    mockedFetch.mockClear();
    await carsxe.recallsBatchResults({ batchId: 'brb_test' });
    expect(lastUrl()).toContain('/v1/recalls-batch/results');

    mockedFetch.mockClear();
    const csv = await carsxe.recallsBatchDownload({ batchId: 'brb_test' });
    expect(lastUrl()).toContain('/v1/recalls-batch/download');
    expect(csv).toBe('vin,hasRecalls\n');
  });

  // [method, params, HTTP method, path, expected query params, expected JSON body]
  const vin = '3TMKB5FNXRM012539';
  const score = { vin, mileage: 42000, zip: '02108', loan_term_months: 48 };
  const registration = {
    vins: [vin],
    events: ['recall_new', 'value_shift'],
    webhook_url: 'https://example.com/hook',
    value_alert: { interval_days: 7 },
    metadata: { fleet_id: 'a' },
  };
  it.each<[string, any, string, string, Record<string, string>, any]>([
    [
      'recallsCampaigns',
      { make: 'volkswagen', code: '37M2' },
      'GET',
      'v1/recalls-campaigns',
      { make: 'volkswagen', code: '37M2' },
      undefined,
    ],
    [
      'recallsCampaignsBulk',
      { make: 'volkswagen', codes: ['37M2', '37M2'] },
      'POST',
      'v1/recalls-campaigns/bulk',
      {},
      { make: 'volkswagen', codes: ['37M2', '37M2'] },
    ],
    ['vehicleDimensions', { vin }, 'GET', 'v1/vehicle/dimensions', { vin }, undefined],
    [
      'vehicleDimensions',
      { plate: '7XER187', state: 'CA' },
      'GET',
      'v1/vehicle/dimensions',
      { plate: '7XER187', state: 'CA' },
      undefined,
    ],
    [
      'vehicleClassify',
      { imageUrl: 'https://example.com/a.jpg' },
      'POST',
      'v1/vehicle/classify',
      {},
      { upload_url: 'https://example.com/a.jpg' },
    ],
    [
      'vehicleTco',
      { vin, zip: '02108', annual_miles: 12000, years: 3 },
      'GET',
      'v1/vehicle/tco',
      { vin, zip: '02108', annual_miles: '12000', years: '3' },
      undefined,
    ],
    ['collateralScore', score, 'POST', 'v1/vehicle/collateral-score', {}, score],
    [
      'collateralScoreBatchSubmit',
      { vehicles: [score] },
      'POST',
      'v1/vehicle/collateral-score/batch',
      {},
      { vehicles: [score] },
    ],
    [
      'collateralScoreBatchStatus',
      { batch_id: 'csb_1' },
      'GET',
      'v1/vehicle/collateral-score/batch',
      { batch_id: 'csb_1' },
      undefined,
    ],
    ['watchlist', undefined, 'GET', 'v1/watchlist', {}, undefined],
    ['watchlist', { limit: 10, cursor: 'c' }, 'GET', 'v1/watchlist', { limit: '10', cursor: 'c' }, undefined],
    ['watchlistRegister', registration, 'POST', 'v1/watchlist/register', {}, registration],
    ['watchlistUnregister', { vins: [vin] }, 'DELETE', 'v1/watchlist/unregister', {}, { vins: [vin] }],
    ['watchlistDashboard', undefined, 'GET', 'v1/watchlist/dashboard', {}, undefined],
    ['watchlistTest', { vin }, 'POST', 'v1/watchlist/test', {}, { vin }],
    ['watchlistEvents', { limit: 5 }, 'GET', 'v1/watchlist/events', { limit: '5' }, undefined],
    ['specs', { vin, intl: 'true' }, 'GET', 'specs', { vin, intl: 'true' }, undefined],
    ['history', { vin, lienTheft: 'true' }, 'GET', 'history', { vin, lienTheft: 'true' }, undefined],
    ['recalls', { vin, country: 'ca' }, 'GET', 'v1/recalls', { vin, country: 'ca' }, undefined],
    [
      'yearMakeModel',
      { year: '2023', make: 'Toyota', model: 'Camry', exact_match: true },
      'GET',
      'v1/ymm',
      { year: '2023', make: 'Toyota', model: 'Camry', exact_match: 'true' },
      undefined,
    ],
  ])('%s(%j) sends %s /%s', async (name, params, method, path, query, body) => {
    await expect((carsxe as any)[name](params)).resolves.toEqual({ success: true });

    const [requestUrl, init] = mockedFetch.mock.calls[0];
    const url = new URL(requestUrl);
    expect(`${url.origin}${url.pathname}`).toBe(`https://api.carsxe.com/${path}`);
    expect(Object.fromEntries(url.searchParams)).toEqual({ key: 'TEST_KEY', source: 'npm', ...query });
    expect(init?.method ?? 'GET').toBe(method);
    if (body === undefined) {
      expect(init).toBeUndefined();
    } else {
      expect(init.headers).toEqual({ 'Content-Type': 'application/json' });
      expect(JSON.parse(init.body)).toEqual(body);
    }
  });

  it('ymmOptions GET /v1/ymm-options', async () => {
    await carsxe.ymmOptions({ dimension: 'models', year: '2023', make: 'Toyota' });
    expect(lastUrl()).toContain('/v1/ymm-options');
    expect(lastUrl()).toContain('dimension=models');
    expect(lastUrl()).toContain('year=2023');
    expect(lastUrl()).toContain('make=Toyota');
  });

  it('ownership lookups use documented paths and params', async () => {
    await carsxe.ownershipVin({ vin: '1FT8X3BT0BEA61538', include: 'demographics' });
    expect(lastUrl()).toContain('/v1/ownership/vin');
    expect(lastUrl()).toContain('vin=1FT8X3BT0BEA61538');
    expect(lastUrl()).toContain('include=demographics');

    mockedFetch.mockClear();
    await carsxe.ownershipPerson({
      first_name: 'John',
      last_name: 'Sample',
      address: '123 Example St',
      zip: '90210',
    });
    expect(lastUrl()).toContain('/v1/ownership/person');
    expect(lastUrl()).toContain('first_name=John');
    expect(lastUrl()).toContain('last_name=Sample');
    expect(lastUrl()).toContain('zip=90210');

    mockedFetch.mockClear();
    await carsxe.ownershipAddress({ address: '123 Example St', zip: '90210', variant: 'vehicle_history' });
    expect(lastUrl()).toContain('/v1/ownership/address');
    expect(lastUrl()).toContain('variant=vehicle_history');

    mockedFetch.mockClear();
    await carsxe.ownershipZip({ zip: '90210', gender: 'F', min_age: 45, page: 1, limit: 15 });
    expect(lastUrl()).toContain('/v1/ownership/zip');
    expect(lastUrl()).toContain('gender=F');
    expect(lastUrl()).toContain('min_age=45');
    expect(lastUrl()).toContain('page=1');
    expect(lastUrl()).toContain('limit=15');
  });
});
