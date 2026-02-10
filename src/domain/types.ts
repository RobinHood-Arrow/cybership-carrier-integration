export interface Address {
  name?: string;
  addressLine1: string;
  addressLine2?: string;
  addressLine3?: string;
  city: string;
  stateProvinceCode?: string;
  postalCode: string;
  countryCode: string;
  residential?: boolean;
}

export interface Package {
  lengthInches: number;
  widthInches: number;
  heightInches: number;
  weightLbs: number;
}

export interface RateRequest {
  origin: Address;
  destination: Address;
  package: Package;
  serviceLevel?: string;
}

export interface RateQuote {
  carrierId: string;
  serviceCode: string;
  serviceName: string;
  amount: number;
  currency: string;
}

export interface RateResponse {
  quotes: RateQuote[];
}
