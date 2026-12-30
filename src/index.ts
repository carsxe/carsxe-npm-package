import fetch, { RequestInit } from 'node-fetch';
import {
  CarsXEOptions,
  VinInput,
  HistoryInput,
  RecallsInput,
  MarketValueInput,
  MarketValueV1Input,
  SpecsInput,
  PlateDecoderParams,
  ImageInput,
  ObdcodesdecoderInput,
  YearMakeModelInput,
  PlateImageRecognitionInput,
  VinOcrInput,
  RecallsYmmInput,
  RecallsBatchSubmitInput,
  RecallsBatchIdInput,
  RecallsCampaignsInput,
  RecallsCampaignsBulkInput,
  VehicleDimensionsInput,
  VehicleClassifyInput,
  VehicleTcoInput,
  CollateralScoreInput,
  CollateralScoreBatchSubmitInput,
  CollateralScoreBatchIdInput,
  WatchlistRegisterInput,
  WatchlistUnregisterInput,
  WatchlistPageInput,
  YmmOptionsInput,
} from './types';

export const Greeter = (name: string) => `CarsXE API says hello ${name}!`;

/** The API stops a request after 9 minutes (540s), so this never cuts off a call that can still succeed. */
const DEFAULT_TIMEOUT_MS = 600_000;
/** setTimeout fires at once for anything larger. */
const MAX_TIMEOUT_MS = 2_147_483_647;

/** 'json-or-text' parses the body as JSON, and returns it as text when it is not JSON. */
type BodyType = 'json' | 'text' | 'json-or-text';

export class CarsXE {
  private timeout: number;

  constructor(private apiKey: string, options: CarsXEOptions = {}) {
    const { timeout = DEFAULT_TIMEOUT_MS } = options;
    if (typeof timeout !== 'number' || !(timeout >= 0 && timeout <= MAX_TIMEOUT_MS)) {
      throw new RangeError(`timeout must be a number of milliseconds from 0 to ${MAX_TIMEOUT_MS}`);
    }
    this.timeout = timeout;
  }

  private getBaseUrl() {
    return 'https://api.carsxe.com';
  }

  private buildUrl(endpoint: string, params: Record<string, any>) {
    const url = new URL(`${this.getBaseUrl()}/${endpoint}`);
    url.searchParams.append('key', this.apiKey);
    url.searchParams.append('source', 'npm');
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined) {
        url.searchParams.append(key, value);
      }
    }
    return url.toString();
  }

  /**
   * One deadline for the whole call, response body included. node-fetch's own `timeout` option is not used:
   * it leaves the socket open when a body stalls, and its timer running when a body fails.
   */
  private async send(url: string, init: RequestInit | undefined, bodyType: BodyType): Promise<any> {
    const run = async (options?: RequestInit) => {
      const res = await fetch(url, options);
      if (bodyType !== 'json-or-text') return res[bodyType]();
      const text = await res.text();
      try {
        return JSON.parse(text);
      } catch {
        return text;
      }
    };
    const { timeout } = this;
    if (!timeout) return run(init);

    // Node 14 has no AbortController. The call still times out there, but the socket is not closed.
    const controller = typeof AbortController === 'undefined' ? undefined : new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const deadline = new Promise<never>((_resolve, reject) => {
      timer = setTimeout(() => {
        const error = new Error(`CarsXE request timed out after ${timeout}ms`);
        error.name = 'TimeoutError';
        // Reject first, so the caller gets this error and not the AbortError.
        reject(error);
        controller?.abort();
      }, timeout);
    });
    // The cast is needed because node-fetch v2 has its own, older AbortSignal type.
    const signal = controller?.signal as RequestInit['signal'];
    try {
      return await Promise.race([run({ ...init, signal }), deadline]);
    } finally {
      clearTimeout(timer);
    }
  }

  /** Errors can hold the API key, in the full URL or in a quoted response body. Remove it before rethrowing. */
  private async request(url: string, init?: RequestInit, bodyType: BodyType = 'json'): Promise<any> {
    try {
      return await this.send(url, init, bodyType);
    } catch (error) {
      const key = this.apiKey;
      const encoded = new URLSearchParams({ key }).toString().slice('key='.length);
      const secrets = key ? [encoded, encodeURIComponent(key), key] : [];
      const clean = (text: string) =>
        secrets
          .reduce((result, secret) => result.split(secret).join('[REDACTED]'), text)
          .replace(/[?#]\S*=\S*?(?=:?\s|$)/g, '');
      const seen: any[] = [];
      for (let err: any = error; err && typeof err === 'object' && seen.indexOf(err) === -1; err = err.cause) {
        seen.push(err);
        for (const field of ['message', 'stack']) {
          if (typeof err[field] === 'string') err[field] = clean(err[field]);
        }
      }
      throw error;
    }
  }

  private async sendJson(method: 'POST' | 'DELETE', endpoint: string, body: Record<string, any>) {
    return this.request(this.buildUrl(endpoint, {}), {
      method,
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });
  }

  public async specs(params: SpecsInput) {
    return this.request(this.buildUrl('specs', { ...params }));
  }

  public async marketvalue(params: MarketValueInput) {
    return this.request(this.buildUrl('v2/marketvalue', { ...params }));
  }

  /** Legacy v1 endpoint. Use `marketvalue` (v2) for new code. With `format: 'xml'` it returns XML as text. */
  public async marketvalueV1(params: MarketValueV1Input) {
    // The API ignores the case of `format`. It still answers with JSON for errors and cached lookups, and sends XML
    // as text/html, so the body decides how it is parsed. Without `xml`, a body that is not JSON is an error.
    const bodyType = String(params.format).toLowerCase() === 'xml' ? 'json-or-text' : 'json';
    return this.request(this.buildUrl('marketvalue', { ...params }), undefined, bodyType);
  }

  public async history(params: HistoryInput) {
    return this.request(this.buildUrl('history', { ...params }));
  }

  public async recalls(params: RecallsInput) {
    return this.request(this.buildUrl('v1/recalls', { ...params }));
  }

  public async recallsYmm(params: RecallsYmmInput) {
    return this.request(this.buildUrl('v1/recalls-ymm', { ...params }));
  }

  public async recallsByYmm(params: RecallsYmmInput) {
    return this.recallsYmm(params);
  }

  public async recallsBatchSubmit(params: RecallsBatchSubmitInput) {
    const url = new URL(`${this.getBaseUrl()}/v1/recalls-batch/submit`);
    url.searchParams.append('key', this.apiKey);
    url.searchParams.append('source', 'npm');
    const body: Record<string, any> = {};
    if (params.vins !== undefined) body.vins = params.vins;
    if (params.csv !== undefined) body.csv = params.csv;
    if (params.csvUrl !== undefined) body.csvUrl = params.csvUrl;
    if (params.webhookUrl !== undefined) body.webhookUrl = params.webhookUrl;
    return this.request(url.toString(), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });
  }

  public async recallsBatchStatus(params: RecallsBatchIdInput) {
    return this.request(this.buildUrl('v1/recalls-batch/status', { ...params }));
  }

  public async recallsBatchResults(params: RecallsBatchIdInput) {
    return this.request(this.buildUrl('v1/recalls-batch/results', { ...params }));
  }

  public async recallsBatchDownload(params: RecallsBatchIdInput): Promise<string> {
    return this.request(this.buildUrl('v1/recalls-batch/download', { ...params }), undefined, 'text');
  }

  public async recallsCampaigns(params: RecallsCampaignsInput) {
    return this.request(this.buildUrl('v1/recalls-campaigns', { ...params }));
  }

  public async recallsCampaignsBulk(params: RecallsCampaignsBulkInput) {
    return this.sendJson('POST', 'v1/recalls-campaigns/bulk', params);
  }

  public async vehicleDimensions(params: VehicleDimensionsInput) {
    return this.request(this.buildUrl('v1/vehicle/dimensions', { ...params }));
  }

  public async vehicleClassify(params: VehicleClassifyInput) {
    return this.sendJson('POST', 'v1/vehicle/classify', { upload_url: params.imageUrl });
  }

  public async vehicleTco(params: VehicleTcoInput) {
    return this.request(this.buildUrl('v1/vehicle/tco', { ...params }));
  }

  public async collateralScore(params: CollateralScoreInput) {
    return this.sendJson('POST', 'v1/vehicle/collateral-score', params);
  }

  public async collateralScoreBatchSubmit(params: CollateralScoreBatchSubmitInput) {
    return this.sendJson('POST', 'v1/vehicle/collateral-score/batch', params);
  }

  public async collateralScoreBatchStatus(params: CollateralScoreBatchIdInput) {
    return this.request(this.buildUrl('v1/vehicle/collateral-score/batch', { ...params }));
  }

  public async watchlist(params: WatchlistPageInput = {}) {
    return this.request(this.buildUrl('v1/watchlist', { ...params }));
  }

  public async watchlistRegister(params: WatchlistRegisterInput) {
    return this.sendJson('POST', 'v1/watchlist/register', params);
  }

  public async watchlistUnregister(params: WatchlistUnregisterInput) {
    return this.sendJson('DELETE', 'v1/watchlist/unregister', params);
  }

  public async watchlistDashboard() {
    return this.request(this.buildUrl('v1/watchlist/dashboard', {}));
  }

  public async watchlistTest(params: VinInput) {
    return this.sendJson('POST', 'v1/watchlist/test', params);
  }

  public async watchlistEvents(params: WatchlistPageInput = {}) {
    return this.request(this.buildUrl('v1/watchlist/events', { ...params }));
  }

  public async internationalVinDecoder(params: VinInput) {
    return this.request(this.buildUrl('v1/international-vin-decoder', { ...params }));
  }

  public async platedecoder(params: PlateDecoderParams) {
    return this.request(this.buildUrl('v2/platedecoder', { ...params }));
  }

  public async lienAndTheft(params: VinInput) {
    return this.request(this.buildUrl('v1/lien-theft', { ...params }));
  }

  public async plateImageRecognition(params: PlateImageRecognitionInput) {
    const url = new URL(`${this.getBaseUrl()}/platerecognition`);
    url.searchParams.append('key', this.apiKey);
    url.searchParams.append('source', 'npm');
    return this.request(url.toString(), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        image: params.imageUrl,
      }),
    });
  }

  public async vinOcr(params: VinOcrInput) {
    const url = new URL(`${this.getBaseUrl()}/v1/vinocr`);
    url.searchParams.append('key', this.apiKey);
    url.searchParams.append('source', 'npm');
    return this.request(url.toString(), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        image: params.imageUrl,
      }),
    });
  }

  public async yearMakeModel(params: YearMakeModelInput) {
    return this.request(this.buildUrl('v1/ymm', { ...params }));
  }

  public async ymmOptions(params: YmmOptionsInput = {}) {
    return this.request(this.buildUrl('v1/ymm-options', { ...params }));
  }

  public async images(params: ImageInput) {
    return this.request(this.buildUrl('images', { ...params }));
  }

  public async obdcodesdecoder(params: ObdcodesdecoderInput) {
    return this.request(this.buildUrl('obdcodesdecoder', { ...params }));
  }
}

export default CarsXE;
