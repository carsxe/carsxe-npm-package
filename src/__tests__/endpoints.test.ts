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
    ['marketvalue', { vin, state: 'CA' }, 'GET', 'v2/marketvalue', { vin, state: 'CA' }, undefined],
    ['marketvalueV1', { vin }, 'GET', 'marketvalue', { vin }, undefined],
    ['marketvalueV1', { vin, format: 'json' }, 'GET', 'marketvalue', { vin, format: 'json' }, undefined],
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
      expect(init.body).toBeUndefined();
    } else {
      expect(init.headers).toEqual({ 'Content-Type': 'application/json' });
      expect(JSON.parse(init.body)).toEqual(body);
    }
  });

  describe.each(['xml', 'XML'] as const)('marketvalueV1 with format %s', (format) => {
    const { Response } = jest.requireActual('node-fetch');

    // The API sends XML as text/html, because Express does that for strings.
    it('returns XML as text', async () => {
      mockedFetch.mockResolvedValue(new Response('<vin/>', { headers: { 'Content-Type': 'text/html' } }));
      await expect(carsxe.marketvalueV1({ vin, format })).resolves.toBe('<vin/>');
      const url = new URL(lastUrl());
      expect(url.pathname).toBe('/marketvalue');
      expect(Object.fromEntries(url.searchParams)).toEqual({ key: 'TEST_KEY', source: 'npm', vin, format });
    });

    // The API sends JSON for errors, cached lookups and the sample VIN.
    it.each([
      [200, { vin, retail: 1000 }],
      [401, { success: false, message: 'Missing API key' }],
    ])('returns a JSON %i response as an object', async (status, body) => {
      const headers = { 'Content-Type': 'application/json; charset=utf-8' };
      mockedFetch.mockResolvedValue(new Response(JSON.stringify(body), { status, headers }));
      await expect(carsxe.marketvalueV1({ vin, format })).resolves.toEqual(body);
    });
  });

  it('marketvalueV1 without format xml rejects a body that is not JSON', async () => {
    const { Response } = jest.requireActual('node-fetch');
    mockedFetch.mockResolvedValue(new Response('<html>Bad gateway</html>', { status: 502 }));
    await expect(carsxe.marketvalueV1({ vin })).rejects.toMatchObject({ type: 'invalid-json' });
  });

  it('vinOcr does not log the request URL or API key', async () => {
    const log = jest.spyOn(console, 'log').mockImplementation(() => undefined);
    try {
      await carsxe.vinOcr({ imageUrl: 'https://example.com/vin.jpg' });
      expect(log).not.toHaveBeenCalled();
    } finally {
      log.mockRestore();
    }
  });

  it('ymmOptions GET /v1/ymm-options', async () => {
    await carsxe.ymmOptions({ dimension: 'models', year: '2023', make: 'Toyota' });
    expect(lastUrl()).toContain('/v1/ymm-options');
    expect(lastUrl()).toContain('dimension=models');
    expect(lastUrl()).toContain('year=2023');
    expect(lastUrl()).toContain('make=Toyota');
  });
});
