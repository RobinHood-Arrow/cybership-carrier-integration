import type { CarrierAdapter } from "../types.js";
import type { RateRequest, RateResponse } from "../../domain/types.js";
import { UpsAuthClient } from "./auth.js";
import { UpsRatingClient } from "./rating-client.js";
import type { Config } from "../../config/index.js";
import type { HttpClient } from "../../http/client.js";
import { createFetchClient } from "../../http/client.js";

const CARRIER_ID = "ups";

export function createUpsAdapter(config: Config, http?: HttpClient): CarrierAdapter {
  const client = http ?? createFetchClient(config.CARRIER_HTTP_TIMEOUT_MS);
  const auth = new UpsAuthClient(
    {
      oauthUrl: config.UPS_OAUTH_URL,
      clientId: config.UPS_CLIENT_ID,
      clientSecret: config.UPS_CLIENT_SECRET,
      timeoutMs: config.CARRIER_HTTP_TIMEOUT_MS,
      refreshBufferSec: config.UPS_TOKEN_REFRESH_BUFFER_SEC,
    },
    client
  );
  const rating = new UpsRatingClient(
    {
      baseUrl: config.UPS_BASE_URL,
      version: config.UPS_RATING_VERSION,
      timeoutMs: config.CARRIER_HTTP_TIMEOUT_MS,
    },
    auth,
    client
  );

  return {
    carrierId: CARRIER_ID,
    async getRates(request: RateRequest): Promise<RateResponse> {
      return rating.getRates(request);
    },
  };
}
