# 🚗 CarsXE API

[![Version](https://img.shields.io/npm/v/carsxe-api.svg)](https://www.npmjs.com/package/carsxe-api)
[![Downloads](https://img.shields.io/npm/dm/carsxe-api.svg)](https://www.npmjs.com/package/carsxe-api)

<!--[![Minified Size](https://img.shields.io/bundlephobia/minzip/carsxe-api)](https://bundlephobia.com/result?p=carsxe-api)-->
<!--[![Try on RunKit](https://badge.runkitcdn.com/carsxe-api.svg)](https://runkit.com/npm/carsxe-api)-->

**CarsXE** is a powerful and developer-friendly API that gives you instant access to a wide range of vehicle data. From VIN decoding and market value estimation to vehicle history, images, OBD code explanations, and plate recognition, CarsXE provides everything you need to build automotive applications at scale.

🌐 **Website:** [https://carsxe.com](https://carsxe.com)  
📄 **Docs:** [https://docs.carsxe.com](https://docs.carsxe.com)

### Products

- [Vehicle History](https://carsxe.com/vehicle-history)
- [Vehicle Plate Decoder](https://carsxe.com/vehicle-plate-decoder)
- [Vehicle Specifications](https://carsxe.com/vehicle-specifications)
- [International VIN Decoder](https://carsxe.com/international-vin-decoder)
- [Vehicle Images](https://carsxe.com/vehicle-images)
- [Vehicle Recalls](https://carsxe.com/vehicle-recalls)
- [Vehicle Market Value](https://carsxe.com/vehicle-market-value)
- [Recall Campaign](https://carsxe.com/recalls-campaigns)
- [Vehicle TCO](https://carsxe.com/vehicle-tco)

---

## 🚀 Installation

```bash
npm install carsxe-api
# or
yarn add carsxe-api
```

### Import the CarsXE API into your code using the following line

```js
import { CarsXE } from 'carsxe-api';
```

### Use the init method to initialize the API and provide your API key

```js
const carsxe = new CarsXE('YOUR_API_KEY');
```

### Use the various endpoint methods provided by the API to access the data you need

## Usage

```js
const vin = 'WBAFR7C57CC811956';

carsxe
  .specs({ vin })
  .then((vehicle) => console.log(vehicle.input.vin))
  .catch((error) => console.error(error));
```

Or using ES modules and async/await:

```js
const vehicle = await carsxe.specs({ vin });

console.log(vehicle.input.vin);
```

## Timeout

Each call has a time limit of 10 minutes by default. This is longer than the API's own limit, so slow calls like `recallsBatchSubmit`, `recallsBatchDownload` and `collateralScoreBatchSubmit` can finish. To change it, pass `timeout` in milliseconds:

```js
const carsxe = new CarsXE('YOUR_API_KEY', { timeout: 30000 }); // 30 seconds
```

The limit covers the whole call, including reading the response. Use `0` for no limit. When a call takes too long, it rejects with an error named `TimeoutError`:

```js
try {
  await carsxe.specs({ vin });
} catch (error) {
  if (error.name === 'TimeoutError') {
    // The call took too long
  }
}
```

A timeout only stops the wait on your side. The API may still finish the request and bill it, so be careful when you retry. If you set a short limit, use a second client with a longer one for batch calls.

## Endpoints

The CarsXE API provides the following endpoint:

`specs` – Decode VIN & get full vehicle specifications (optional: `deepdata`, `intl: 'true'` to fall back to the international decoder for non-US vehicles) ([Vehicle Specifications](https://carsxe.com/vehicle-specifications))

`internationalVinDecoder` – Decode VIN with worldwide support ([International VIN Decoder](https://carsxe.com/international-vin-decoder))

`platedecoder` – Decode license plate info (plate, state, country) ([Vehicle Plate Decoder](https://carsxe.com/vehicle-plate-decoder))

`marketvalue` – Estimate vehicle market value based on VIN (optional: `state`, `mileage`, `condition`) ([Vehicle Market Value](https://carsxe.com/vehicle-market-value))

`marketvalueV1` – Legacy v1 market value (`vin`, optional `format`). Use `marketvalue` (v2) for new code. See [Legacy market value (v1)](#legacy-market-value-v1)

`history` – Retrieve vehicle history (title records, accidents, etc.; optional `lienTheft: 'true'` adds lien and theft results) ([Vehicle History](https://carsxe.com/vehicle-history))

`images` – Fetch images by make, model, year, trim ([Vehicle Images](https://carsxe.com/vehicle-images))

`recalls` – Get safety recall data for a VIN (optional `country`: `us`, `ca`, `mx`, `auto`) ([Vehicle Recalls](https://carsxe.com/vehicle-recalls))

`recallsYmm` / `recallsByYmm` – Get safety recalls by year, make, and model (no VIN required) ([Vehicle Recalls](https://carsxe.com/vehicle-recalls))

`recallsBatchSubmit` – Submit a bulk recalls batch (`vins[]` and/or `csv` and/or `csvUrl`, optional `webhookUrl`) ([Vehicle Recalls](https://carsxe.com/vehicle-recalls))

`recallsBatchStatus` – Check bulk recalls batch status by `batchId` ([Vehicle Recalls](https://carsxe.com/vehicle-recalls))

`recallsBatchResults` – Fetch completed bulk recalls results as JSON by `batchId` ([Vehicle Recalls](https://carsxe.com/vehicle-recalls))

`recallsBatchDownload` – Download completed bulk recalls results as CSV by `batchId` ([Vehicle Recalls](https://carsxe.com/vehicle-recalls))

`recallsCampaigns` – Look up a manufacturer recall campaign code (`make`, `code`) ([Recall Campaign](https://carsxe.com/recalls-campaigns))

`recallsCampaignsBulk` – Look up 1 to 100 campaign codes for one make (`make`, `codes[]`) ([Recall Campaign](https://carsxe.com/recalls-campaigns))

`vehicleDimensions` – Get measurements, parking category and weight class by exactly one of: `vin`; `plate` + `state` (US); or `year` + `make` + `model` + `trim`

`vehicleClassify` – Get the same dimensions data from a photo of one US plate (`imageUrl`)

`vehicleTco` – Project total cost of ownership (`vin`, `zip`, `annual_miles`, optional `years`). Available on request ([Vehicle TCO](https://carsxe.com/vehicle-tco))

`collateralScore` – Score vehicle collateral risk for lenders (`vin`, `mileage`, `zip`, optional `loan_term_months`). Available on request

`collateralScoreBatchSubmit` – Score 1 to 500 vehicles in one batch (`vehicles[]`, optional `webhook_url`). Available on request

`collateralScoreBatchStatus` – Get collateral score batch progress and results by `batch_id`

> **Note:** VIN Watchlist endpoints work only when VIN Watchlist is available (otherwise they return 404), and your account must be on credit billing (otherwise 403).

`watchlistRegister` – Monitor 1 to 25 VINs and get webhooks for recall and value changes (`vins[]`, `events[]`, `webhook_url`, optional `value_alert`, `metadata`)

`watchlistUnregister` – Stop monitoring 1 to 25 VINs (`vins[]`)

`watchlist` – List monitored VINs (optional `limit`, `cursor`)

`watchlistDashboard` – Get a summary of the monitored fleet

`watchlistTest` – Send a test webhook event for a registered `vin`

`watchlistEvents` – List webhook events and delivery status (optional `limit`, `cursor`)

`plateImageRecognition` – Read & decode plates from images ([Vehicle Plate Decoder](https://carsxe.com/vehicle-plate-decoder))

<img alt="Plate recognition sample" src="https://imagedelivery.net/moyiiSImjJPI_EZVxNMBBw/f49aed53-d736-4370-f3f4-97418841c800/public" width="280" />

`vinOcr` – Extract VINs from images using OCR

`yearMakeModel` – Query vehicle by year, make, model and trim (optional); set `exact_match: true` to turn off fuzzy matching

`ymmOptions` – Populate year/make/model/trim/variant dropdown options (`dimension?`, `year?`, `make?`, `model?`, `trim?`)

`obdcodesdecoder` – Decode OBD error/diagnostic codes

`lienAndTheft` – Check for liens and theft records by VIN

To use any of these endpoint methods, call the method and provide the necessary parameters, as shown in the following examples:

```js
// VIN Specifications
const specs = await carsxe.specs({ vin: 'WBAFR7C57CC811956' });

// International VIN Decoder
const intVin = await carsxe.internationalVinDecoder({ vin: 'WF0MXXGBWM8R43240' });

// Market Value (vin required; state, mileage, condition optional)
const valueDetailed = await carsxe.marketvalue({ vin: 'WBAFR7C57CC811956', state: 'CA', mileage: '45000', condition: 'clean' });

// History
const history = await carsxe.history({ vin: 'WBAFR7C57CC811956' });

// License Plate Decoder
const plate = await carsxe.platedecoder({ plate: '7XER187', state: 'CA', country: 'US' });

// Vehicle Images
const imgs = await carsxe.images({ make: 'BMW', model: 'X5', year: '2019' });

// Vehicle Recalls
const recalls = await carsxe.recalls({ vin: '1C4JJXR64PW696340' });

// Recalls by Year, Make & Model
const recallsYmm = await carsxe.recallsYmm({ year: '2023', make: 'Toyota', model: 'Camry' });

// Recalls Batch — submit, poll, results, CSV download
const batch = await carsxe.recallsBatchSubmit({
  vins: ['1HGBH41JXMN109186', '5YJSA1E26HF000001'],
  webhookUrl: 'https://example.com/webhooks/carsxe-recalls',
});
const batchStatus = await carsxe.recallsBatchStatus({ batchId: batch.data.batchId });
const batchResults = await carsxe.recallsBatchResults({ batchId: batch.data.batchId });
const batchCsv = await carsxe.recallsBatchDownload({ batchId: batch.data.batchId });

// Recall Campaign — one code, or up to 100 codes for one make
const campaign = await carsxe.recallsCampaigns({ make: 'volkswagen', code: '37M2' });
const campaigns = await carsxe.recallsCampaignsBulk({ make: 'volkswagen', codes: ['37M2', '37M3'] });

// Vehicle Dimensions — by VIN, US plate + state, or year/make/model/trim
const dimensions = await carsxe.vehicleDimensions({ vin: '3TMKB5FNXRM012539' });

// Vehicle Classify — dimensions from a photo of one US plate
const classified = await carsxe.vehicleClassify({ imageUrl: 'https://example.com/us-plate.jpg' });

// Vehicle Total Cost of Ownership (available on request)
const tco = await carsxe.vehicleTco({ vin: '4T1BF1FK6HU280187', zip: '20878', annual_miles: 12000 });

// Collateral Score (available on request)
const vehicle = { vin: '3TMKB5FNXRM012539', mileage: 42000, zip: '20878', loan_term_months: 48 };
const collateral = await carsxe.collateralScore(vehicle);
const scoreBatch = await carsxe.collateralScoreBatchSubmit({ vehicles: [vehicle] });
const scoreResults = await carsxe.collateralScoreBatchStatus({ batch_id: scoreBatch.batch_id });

// VIN Watchlist (requires credit billing) — store the webhook_secret returned for each VIN
const registered = await carsxe.watchlistRegister({
  vins: ['1HGCV1F34LA000001'],
  events: ['recall_new', 'recall_remedy_available', 'value_shift'],
  webhook_url: 'https://example.com/webhooks/carsxe-watchlist',
  value_alert: { interval_days: 7, threshold_percent: 8, comparison_days: 30 },
});
const watched = await carsxe.watchlist({ limit: 25 });
const fleet = await carsxe.watchlistDashboard();
await carsxe.watchlistTest({ vin: '1HGCV1F34LA000001' });
const events = await carsxe.watchlistEvents({ limit: 25 });
await carsxe.watchlistUnregister({ vins: ['1HGCV1F34LA000001'] });

// Plate Image Recognition
const plateImg = await carsxe.plateImageRecognition({ imageUrl: 'https://imagedelivery.net/moyiiSImjJPI_EZVxNMBBw/f49aed53-d736-4370-f3f4-97418841c800/public' });

// VIN OCR from image
const vinOcr = await carsxe.vinOcr({ imageUrl: 'https://user-images.githubusercontent.com/5663423/30922082-64edb4fa-a3a8-11e7-873e-3fbcdce8ea3a.png' });

// Year‑Make‑Model search
const ymm = await carsxe.yearMakeModel({ year: '2023', make: 'Toyota', model: 'Camry' });

// Year/Make/Model Options (dropdowns)
const ymmOpts = await carsxe.ymmOptions({ dimension: 'models', year: '2023', make: 'Toyota' });

// OBD Code Decoder
const obd = await carsxe.obdcodesdecoder({ code: 'P0115' });

// Lien and Theft Check
const lienTheft = await carsxe.lienAndTheft({ vin: '2C3CDXFG1FH762860' });
```

### Legacy market value (v1)

`marketvalueV1` calls the legacy v1 endpoint (`GET /marketvalue`). It still works for existing integrations. For new code, use `marketvalue` (v2), which also supports `state`, `mileage` and `condition`.

> **Note:** `marketvalueV1` is not in every release. To upgrade to the newest release, run `npm install carsxe-api@latest`. If it is still missing, it is not published yet.

Required: `vin`. Optional: `format` (`'json'` by default). With `format: 'xml'`, the method returns XML as text. The API can still answer with JSON, for example for errors and cached lookups. The method returns that as an object.

```js
const valueV1 = await carsxe.marketvalueV1({ vin: 'WBAFR7C57CC811956' });
```

In these examples, each endpoint method is called with the necessary parameters, and the results are returned through a callback function. The callback function receives two arguments: an error object (if an error occurred) and the data returned by the endpoint. The data can then be used in your code as needed.

Overall, the CarsXE API provides a range of powerful, easy-to-use tools for accessing vehicle data and integrating it into your applications and services. By using the endpoint methods provided by the API, you can quickly and easily get the information you need, when you need it, and take your business to the next level. Whether you are a developer looking for vehicle data for your applications, or a business owner looking to enhance your services with vehicle data, the CarsXE API has something to offer. Try it today and see how easy it is to access the vehicle data you need, without any hassle or inconvenience.

## Contributing

We welcome contributions to the CarsXE API! If you have ideas for improvements, bug fixes, or new features, please feel free to submit a pull request or open an issue on our GitHub repository.
PRs and issues are welcome at:
🔗 <https://github.com/carsxe/carsxe-api-npm>
