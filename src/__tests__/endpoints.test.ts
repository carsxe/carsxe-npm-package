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

  it('ymmOptions GET /v1/ymm-options', async () => {
    await carsxe.ymmOptions({ dimension: 'models', year: '2023', make: 'Toyota' });
    expect(lastUrl()).toContain('/v1/ymm-options');
    expect(lastUrl()).toContain('dimension=models');
    expect(lastUrl()).toContain('year=2023');
    expect(lastUrl()).toContain('make=Toyota');
  });
});
