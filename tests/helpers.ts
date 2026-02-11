import { loadConfig } from "../src/config/index.js";
import type { Config } from "../src/config/index.js";

export const testEnv: Record<string, string> = {
  UPS_CLIENT_ID: "test-client-id",
  UPS_CLIENT_SECRET: "test-client-secret",
  UPS_BASE_URL: "https://wwwcie.ups.com",
  UPS_OAUTH_URL: "https://wwwcie.ups.com/security/v1/oauth/token",
  UPS_RATING_VERSION: "v2409",
  CARRIER_HTTP_TIMEOUT_MS: "10000",
  UPS_TOKEN_REFRESH_BUFFER_SEC: "60",
};

export function getTestConfig(overrides: Partial<Record<string, string>> = {}): Config {
  return loadConfig({ ...testEnv, ...overrides });
}

export const sampleRateRequest = {
  origin: {
    name: "Shipper",
    addressLine1: "123 Main St",
    city: "Timonium",
    stateProvinceCode: "MD",
    postalCode: "21093",
    countryCode: "US",
  },
  destination: {
    name: "Recipient",
    addressLine1: "456 Oak Ave",
    city: "Alpharetta",
    stateProvinceCode: "GA",
    postalCode: "30005",
    countryCode: "US",
  },
  package: {
    lengthInches: 5,
    widthInches: 5,
    heightInches: 5,
    weightLbs: 1,
  },
};

export const sampleUpsRateResponse = {
  RateResponse: {
    RatedShipment: [
      { Service: { Code: "03", Description: "Ground" }, TotalCharge: { MonetaryValue: "12.50", CurrencyCode: "USD" } },
      { Service: { Code: "01", Description: "Next Day Air" }, TotalCharge: { MonetaryValue: "28.00", CurrencyCode: "USD" } },
    ],
  },
};

export const sampleUpsOAuthResponse = {
  access_token: "test-token-123",
  expires_in: 3600,
  token_type: "Bearer",
};
