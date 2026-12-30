jest.mock('node-fetch', () => ({
  __esModule: true,
  default: jest.fn(jest.requireActual<any>('node-fetch')),
}));

import { createServer, Server } from 'http';
import { AddressInfo } from 'net';
import { inspect } from 'util';
import fetch from 'node-fetch';
import CarsXE from '../index';

// Fake keys and local servers only. No live API calls.
const KEYS = { plain: 'cxe_test_FAKE123', special: 'cxe test+FAKE/1=2&3?4#5%6é' };
const VIN = '3TMKB5FNXRM012539';

const listen = (server: Server) =>
  new Promise<string>((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve(`http://127.0.0.1:${(server.address() as AddressInfo).port}`));
  });
const close = (server: Server) => new Promise((resolve) => server.close(resolve));

describe('API key does not leak', () => {
  let serverUrl: string;
  let refusedUrl: string;
  let output: jest.SpyInstance[];

  const server = createServer((req, res) => {
    const [, mode] = req.url!.split('/');
    const query = req.url!.slice(req.url!.indexOf('?'));
    if (mode === 'loop') res.writeHead(307, { Location: req.url! });
    if (mode === 'redirect') res.writeHead(307, { Location: `${refusedUrl}/moved${query}` });
    if (mode === 'echo') {
      const key = new URLSearchParams(query).get('key')!;
      return res.end(`${key} ${query.slice('?key='.length).split('&')[0]} ${encodeURIComponent(key)}`);
    }
    res.end(mode === 'ok' ? '{"success":true}' : '<html>');
  });

  beforeAll(async () => {
    serverUrl = await listen(server);
    const unused = createServer();
    refusedUrl = await listen(unused);
    await close(unused);
  });

  afterAll(() => close(server));

  beforeEach(() => {
    output = [
      ...(['log', 'info', 'warn', 'error', 'debug'] as const).map((name) => jest.spyOn(console, name)),
      jest.spyOn(process.stdout, 'write'),
      jest.spyOn(process.stderr, 'write'),
    ].map((spy: jest.SpyInstance) => spy.mockImplementation(() => true));
  });

  afterEach(() => output.forEach((spy) => spy.mockRestore()));

  function client(key: string, baseUrl: string) {
    const carsxe = new CarsXE(key);
    (carsxe as any).getBaseUrl = () => baseUrl;
    return carsxe;
  }

  function expectNoKey(error: any, key: string) {
    const printed = output.map((spy) => inspect(spy.mock.calls));
    const texts = [String(error), error.message, error.stack, JSON.stringify(error), ...printed];
    texts.push(inspect(error, { depth: null, showHidden: true }), inspect(error.cause, { depth: null }));
    const encoded = new URLSearchParams({ key }).toString().slice('key='.length);
    for (const text of texts) {
      for (const secret of [key, encoded, encodeURIComponent(key)]) expect(text).not.toContain(secret);
    }
  }

  const failures: [string, () => string, string, string | undefined, string][] = [
    ['refused connection', () => refusedUrl, 'system', 'ECONNREFUSED', 'request to http'],
    ['failed redirect', () => `${serverUrl}/redirect`, 'system', 'ECONNREFUSED', '/moved failed, reason: '],
    ['redirect limit', () => `${serverUrl}/loop`, 'max-redirect', undefined, 'maximum redirect reached at: http'],
    ['invalid JSON', () => `${serverUrl}/html`, 'invalid-json', undefined, 'invalid json response body at http'],
  ];
  const calls: [string, (carsxe: CarsXE) => Promise<any>][] = [
    ['GET', (carsxe) => carsxe.specs({ vin: VIN })],
    ['GET marketvalueV1', (carsxe) => carsxe.marketvalueV1({ vin: VIN })],
    ['POST', (carsxe) => carsxe.vinOcr({ imageUrl: 'https://example.com/vin.jpg' })],
  ];

  describe.each(Object.entries(KEYS))('%s key', (_name, key) => {
    describe.each(calls)('%s', (_method, call) => {
      it.each(failures)('%s', async (_failure, baseUrl, type, code, message) => {
        const error = await call(client(key, baseUrl())).catch((e) => e);
        expect(error).toMatchObject({ name: 'FetchError', type });
        expect(error.code).toBe(code);
        expect(error.message).toContain(message);
        expectNoKey(error, key);
      });
    });

    it('nested cause', async () => {
      const url = `https://api.carsxe.com/specs?${new URLSearchParams({ key })}`;
      const cause: any = new TypeError(`inner ${url}: closed ${key}`);
      const error: any = new Error(`outer ${url}`);
      // Not enumerable, like a native cause. The cycle must not hang.
      Object.defineProperty(error, 'cause', { value: cause });
      Object.defineProperty(cause, 'cause', { value: error });
      (fetch as unknown as jest.Mock).mockRejectedValueOnce(error);
      await expect(client(key, serverUrl).specs({ vin: VIN })).rejects.toBe(error);
      expect(error.cause).toBe(cause);
      expect(cause.message).toBe('inner https://api.carsxe.com/specs: closed [REDACTED]');
      expectNoKey(error, key);
    });

    it('vinOcr prints nothing', async () => {
      const result = await client(key, `${serverUrl}/ok`).vinOcr({ imageUrl: 'https://example.com/vin.jpg' });
      expect(result).toEqual({ success: true });
      output.forEach((spy) => expect(spy).not.toHaveBeenCalled());
    });
  });

  it('redacts a key that the response repeats, and handles an empty key', async () => {
    // Node quotes only short bodies in full, so this key is short.
    const key = 'k &';
    const error = await client(key, `${serverUrl}/echo`)
      .specs({ vin: VIN })
      .catch((e) => e);
    expect(error).toMatchObject({ name: 'FetchError', type: 'invalid-json' });
    expect(error.message).toContain('"[REDACTED] [REDACTED] [REDACTED]"');
    expectNoKey(error, key);

    const emptyKeyError = await client('', `${serverUrl}/html`)
      .specs({ vin: VIN })
      .catch((e) => e);
    expect(emptyKeyError).toMatchObject({ name: 'FetchError', type: 'invalid-json' });
    expect(emptyKeyError.message).toContain(`${serverUrl}/html/specs reason: `);
    expect(emptyKeyError.message).not.toContain('REDACTED');
  });
});
