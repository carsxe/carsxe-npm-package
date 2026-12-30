import fetch, { RequestInit } from 'node-fetch';
import {
  VinInput,
  HistoryInput,
  RecallsInput,
  MarketValueInput,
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

export class CarsXE {
  constructor(private apiKey: string) {}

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

  /** Errors can hold the API key, in the full URL or in a quoted response body. Remove it before rethrowing. */
  private async request(url: string, init?: RequestInit, bodyType: 'json' | 'text' = 'json'): Promise<any> {
    try {
      const res = await fetch(url, init);
      return await res[bodyType]();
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
