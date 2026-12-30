import { createServer, Server } from 'http';
import { AddressInfo } from 'net';
import CarsXE from '../index';

// Fake key and a local server only. No live API calls.
const KEY = 'cxe_test_FAKE123';
const VIN = '3TMKB5FNXRM012539';
const DEFAULT_TIMEOUT_MS = 600_000;
const API_LIMIT_MS = 540_000;

describe('timeout', () => {
  let server: Server;
  let baseUrl: string;
  let closed: Promise<void>;
  let setTimer: jest.SpyInstance;
  let clearTimer: jest.SpyInstance;

  beforeEach(async () => {
    let onClosed: () => void;
    closed = new Promise((resolve) => (onClosed = resolve));
    server = createServer((req, res) => {
      const mode = req.url!.split('/')[1];
      req.socket.on('close', () => onClosed());
      if (mode === 'silent') return;
      if (mode === 'stall') return res.write('{"success"');
      if (mode === 'html') return res.end('<html>');
      if (mode === 'gzip') return res.writeHead(200, { 'Content-Encoding': 'gzip' }).end('not gzip');
      setTimeout(() => res.end('{"success":true}'), mode === 'slow' ? 150 : 0);
    });
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    setTimer = jest.spyOn(global, 'setTimeout');
    clearTimer = jest.spyOn(global, 'clearTimeout');
  });

  afterEach(async () => {
    jest.restoreAllMocks();
    await new Promise((resolve) => server.close(resolve));
  });

  function client(mode: string, options?: { timeout?: number }) {
    const carsxe = new CarsXE(KEY, options);
    (carsxe as any).getBaseUrl = () => `${baseUrl}/${mode}`;
    return carsxe;
  }

  /** The timers set with this delay, and whether each one was cleared. */
  function timers(delay: number) {
    const cleared = clearTimer.mock.calls.map(([timer]) => timer);
    return setTimer.mock.calls
      .map(([, ms], i) => ({ ms, cleared: cleared.includes(setTimer.mock.results[i].value) }))
      .filter(({ ms }) => ms === delay)
      .map((timer) => timer.cleared);
  }

  const calls: [string, (carsxe: CarsXE) => Promise<any>][] = [
    ['GET', (carsxe) => carsxe.specs({ vin: VIN })],
    ['POST', (carsxe) => carsxe.recallsBatchSubmit({ vins: [VIN] })],
    ['text', (carsxe) => carsxe.recallsBatchDownload({ batchId: 'brb_test' })],
  ];

  describe.each(calls)('%s', (_name, call) => {
    it.each(['silent', 'stall'])('rejects and closes the socket when the server is %s', async (mode) => {
      const error = await call(client(mode, { timeout: 100 })).catch((e) => e);
      expect(error).toBeInstanceOf(Error);
      expect(error).toMatchObject({ name: 'TimeoutError', message: 'CarsXE request timed out after 100ms' });
      expect(error.stack).not.toContain(KEY);
      await closed;
    });
  });

  const slowCalls: [string, (carsxe: CarsXE) => Promise<any>][] = [
    ['recallsBatchSubmit', (carsxe) => carsxe.recallsBatchSubmit({ vins: [VIN] })],
    ['recallsBatchResults', (carsxe) => carsxe.recallsBatchResults({ batchId: 'brb_test' })],
    ['recallsCampaignsBulk', (carsxe) => carsxe.recallsCampaignsBulk({ make: 'volkswagen', codes: ['37M2'] })],
    [
      'collateralScoreBatchSubmit',
      (carsxe) => carsxe.collateralScoreBatchSubmit({ vehicles: [{ vin: VIN, mileage: 42000, zip: '20878' }] }),
    ],
    ['collateralScoreBatchStatus', (carsxe) => carsxe.collateralScoreBatchStatus({ batch_id: 'csb_test' })],
  ];

  it.each(slowCalls)('%s gets the default limit, longer than the API limit', async (_name, call) => {
    await expect(call(client('slow'))).resolves.toEqual({ success: true });
    expect(timers(DEFAULT_TIMEOUT_MS)).toEqual([true]);
    expect(DEFAULT_TIMEOUT_MS).toBeGreaterThan(API_LIMIT_MS);
  });

  it.each(['html', 'gzip'])('clears the timer and keeps the original error for a bad %s body', async (mode) => {
    await expect(client(mode).specs({ vin: VIN })).rejects.toMatchObject({ name: 'FetchError' });
    expect(timers(DEFAULT_TIMEOUT_MS)).toEqual([true]);
  });

  it('uses the default for undefined, and no limit for 0', async () => {
    await client('ok', { timeout: undefined }).specs({ vin: VIN });
    expect(timers(DEFAULT_TIMEOUT_MS)).toEqual([true]);

    setTimer.mockClear();
    await expect(client('slow', { timeout: 0 }).specs({ vin: VIN })).resolves.toEqual({ success: true });
    // Only the test server's own delay.
    expect(setTimer.mock.calls.map(([, ms]) => ms).filter((ms) => ms === 0 || ms >= 1000)).toEqual([]);
  });

  it('still times out without AbortController (Node 14)', async () => {
    const original = global.AbortController;
    delete (global as any).AbortController;
    try {
      await expect(client('silent', { timeout: 100 }).specs({ vin: VIN })).rejects.toMatchObject({
        name: 'TimeoutError',
      });
    } finally {
      global.AbortController = original;
      server.closeAllConnections();
    }
  });

  it.each([-1, NaN, Infinity, 2 ** 31, '1000', null])('refuses timeout %p', (timeout) => {
    expect(() => new CarsXE(KEY, { timeout: timeout as number })).toThrow(RangeError);
  });
});
