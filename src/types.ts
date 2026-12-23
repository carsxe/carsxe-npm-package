// Input for VIN-based endpoints
export type VinInput = {
  vin: string;
};

// Input for Vehicle History
export type HistoryInput = VinInput & {
  // Attach lien and theft results to the same response
  lienTheft?: 'true' | '1';
};

// Input for Recalls by VIN
export type RecallsInput = VinInput & {
  country?: 'us' | 'ca' | 'mx' | 'auto';
};

// Input for Market Value endpoint
export type MarketValueInput = {
  vin: string;
  state?: string;
  mileage?: string;
  condition?: 'excellent' | 'clean' | 'average' | 'rough';
};

export type SpecsInput = {
  vin: string;
  deepdata?: string;
  // Opt in to the international VIN decoder when the standard decode finds no vehicle
  intl?: 'true' | '1';
  disableIntVINDecoding?: string;
};

// Input for Plate Decoder
export type PlateDecoderParams = {
  plate: string;
  country: string;
  state?: string;
  district?: string;
};

// Input for Vehicle Image Lookup
export type ImageInput = {
  make: string;
  model: string;
  year?: string;
  trim?: string;
  color?: string;
  transparent?: boolean;
  angle?: 'front' | 'side' | 'back';
  photoType?: 'interior' | 'exterior' | 'engine';
  size?: 'Small' | 'Medium' | 'Large' | 'Wallpaper' | 'All';
  // A preset, or a comma-separated list of labels such as 'cc_publicdomain,cc_attribute'
  license?: 'Public' | 'Share' | 'ShareCommercially' | 'Modify' | 'ModifyCommercially' | (string & {});
};

// Input for OBD Code Decoder
export type ObdcodesdecoderInput = {
  code: string;
};

// Input for Plate Image Recognition
export type PlateImageRecognitionInput = {
  imageUrl: string;
};

// Input for VIN OCR from Image
export type VinOcrInput = {
  imageUrl: string;
};

// Input for Year/Make/Model Search
export type YearMakeModelInput = {
  year: string;
  make: string;
  model: string;
  trim?: string;
  exact_match?: boolean;
};

// Input for Recalls by Year/Make/Model
export type RecallsYmmInput = {
  year: string;
  make: string;
  model: string;
};

// Input for Recalls Batch submit
export type RecallsBatchSubmitInput = {
  vins?: string[];
  csv?: string;
  csvUrl?: string;
  webhookUrl?: string;
};

// Input for Recalls Batch status / results / download
export type RecallsBatchIdInput = {
  batchId: string;
};

// Input for Recall Campaign lookup
export type RecallsCampaignsInput = {
  make: string;
  code: string;
};

// Input for Bulk Campaign Lookup (1 to 100 codes for one make)
export type RecallsCampaignsBulkInput = {
  make: string;
  codes: string[];
};

// Input for Vehicle Dimensions: exactly one of VIN, US plate + state, or year/make/model/trim
export type VehicleDimensionsInput =
  | { vin: string }
  | { plate: string; state: string }
  | { year: string; make: string; model: string; trim: string };

// Input for Vehicle Classify (public image URL showing one US plate)
export type VehicleClassifyInput = {
  imageUrl: string;
};

// Input for Vehicle Total Cost of Ownership
export type VehicleTcoInput = {
  vin: string;
  zip: string;
  annual_miles: number;
  years?: number;
};

// Input for Collateral Score
export type CollateralScoreInput = {
  vin: string;
  mileage: number;
  zip: string;
  loan_term_months?: number;
};

// Input for Collateral Score Batch submit (1 to 500 vehicles)
export type CollateralScoreBatchSubmitInput = {
  vehicles: CollateralScoreInput[];
  webhook_url?: string;
};

// Input for Collateral Score Batch status and results
export type CollateralScoreBatchIdInput = {
  batch_id: string;
};

export type WatchlistEventType = 'recall_new' | 'recall_remedy_available' | 'value_shift';

// Input for VIN Watchlist register (1 to 25 VINs)
export type WatchlistRegisterInput = {
  vins: string[];
  events: WatchlistEventType[];
  webhook_url: string;
  metadata?: Record<string, any>;
  // Only valid with the value_shift event
  value_alert?: {
    interval_days?: number;
    threshold_percent?: number;
    comparison_days?: number;
  };
};

// Input for VIN Watchlist unregister (1 to 25 VINs)
export type WatchlistUnregisterInput = {
  vins: string[];
};

// Input for VIN Watchlist paginated lists
export type WatchlistPageInput = {
  limit?: number;
  cursor?: string;
};

// Input for Year/Make/Model Options dropdowns
export type YmmOptionsInput = {
  dimension?: 'years' | 'makes' | 'models' | 'trims' | 'variants';
  year?: string;
  make?: string;
  model?: string;
  trim?: string;
};

// Input for Ownership by VIN
export type OwnershipVinInput = {
  vin: string;
  include?: string;
};

// Input for Ownership by person
export type OwnershipPersonInput = {
  first_name: string;
  last_name: string;
  address: string;
  zip: string;
  include?: string;
};

// Input for Ownership by address
export type OwnershipAddressInput = {
  address: string;
  zip: string;
  include?: string;
  variant?: string;
};

// Input for Ownership by ZIP
export type OwnershipZipInput = {
  zip: string;
  gender?: string;
  min_age?: string | number;
  max_age?: string | number;
  income?: string;
  page?: string | number;
  limit?: string | number;
  include?: string;
};
