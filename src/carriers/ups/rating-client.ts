import type { HttpClient } from "../../http/client.js";
import { CarrierError, CarrierErrorCode } from "../../errors.js";
import type { RateRequest, RateResponse } from "../../domain/types.js";
import type { UpsAuthClient } from "./auth.js";
import { buildUpsRateRequestBody, parseUpsRateResponse } from "./rating-mapper.js";

const CARRIER_ID = "ups";

export interface UpsRatingConfig {
  baseUrl: string;
  version: string;
  timeoutMs: number;
}

export class UpsRatingClient {
  constructor(
    private readonly config: UpsRatingConfig,
    private readonly auth: UpsAuthClient,
    private readonly http: HttpClient
  ) {}

  async getRates(request: RateRequest): Promise<RateResponse> {
    try {
      return await this.doGetRates(request);
    } catch (err) {
      if (err instanceof CarrierError) throw err;
      const message = err instanceof Error ? err.message : String(err);
      const name = err instanceof Error ? err.name : "";
      if (name === "AbortError" || message === "Request timeout" || (err as Error & { code?: string }).code === "ETIMEDOUT") {
        throw new CarrierError({ code: CarrierErrorCode.TIMEOUT, message: "Carrier request timed out" });
      }
      throw new CarrierError({
        code: CarrierErrorCode.NETWORK,
        message: "Carrier request failed",
        detail: message,
      });
    }
  }

  private async doGetRates(request: RateRequest): Promise<RateResponse> {
    const token = await this.auth.getValidToken();
    const requestOption = request.serviceLevel ? "Rate" : "Shop";
    const path = `${this.config.baseUrl}/api/rating/${this.config.version}/${requestOption}`;
    const body = buildUpsRateRequestBody(request);

    const res = await this.http.send({
      method: "POST",
      url: path,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        transId: crypto.randomUUID().slice(0, 32),
        transactionSrc: "cybership",
      },
      body: JSON.stringify(body),
    });

    if (res.status === 401) {
      this.auth.invalidate();
      throw new CarrierError({
        code: CarrierErrorCode.AUTH_FAILED,
        message: "UPS authentication expired or invalid",
        httpStatus: 401,
      });
    }

    if (res.status === 429) {
      throw new CarrierError({
        code: CarrierErrorCode.RATE_LIMITED,
        message: "Carrier rate limit exceeded",
        httpStatus: 429,
      });
    }

    if (res.status === 400 || res.status === 403) {
      let detail: string | undefined;
      try {
        const errBody = JSON.parse(res.body) as { response?: { errors?: Array<{ message?: string }> } };
        const messages = errBody?.response?.errors?.map((e) => e.message).filter(Boolean);
        if (messages?.length) detail = messages.join("; ");
      } catch {
        detail = res.body.slice(0, 500);
      }
      throw new CarrierError({
        code: res.status === 403 ? CarrierErrorCode.AUTH_FAILED : CarrierErrorCode.BAD_REQUEST,
        message: res.status === 403 ? "UPS access denied" : "Invalid rate request",
        httpStatus: res.status,
        detail,
      });
    }

    if (res.status >= 500) {
      throw new CarrierError({
        code: CarrierErrorCode.SERVER_ERROR,
        message: "Carrier server error",
        httpStatus: res.status,
        detail: res.body.slice(0, 500),
      });
    }

    if (res.status !== 200) {
      throw new CarrierError({
        code: CarrierErrorCode.UNKNOWN,
        message: `Unexpected response status ${res.status}`,
        httpStatus: res.status,
      });
    }

    try {
      const quotes = parseUpsRateResponse(res.body, CARRIER_ID);
      return { quotes };
    } catch (err) {
      if (err instanceof CarrierError) throw err;
      throw new CarrierError({
        code: CarrierErrorCode.MALFORMED_RESPONSE,
        message: "Invalid rate response from carrier",
        detail: err instanceof Error ? err.message : String(err),
      });
    }
  }
}
