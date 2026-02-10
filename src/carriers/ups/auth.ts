import type { HttpClient } from "../../http/client.js";
import { CarrierError, CarrierErrorCode } from "../../errors.js";

export interface UpsAuthConfig {
  oauthUrl: string;
  clientId: string;
  clientSecret: string;
  timeoutMs: number;
  refreshBufferSec: number;
}

interface TokenResult {
  access_token: string;
  expires_in: number;
}

function parseTokenResponse(body: string): TokenResult {
  try {
    const raw = JSON.parse(body) as unknown;
    if (raw && typeof raw === "object" && "access_token" in raw && "expires_in" in raw) {
      const t = raw as Record<string, unknown>;
      return {
        access_token: String(t.access_token),
        expires_in: Number(t.expires_in),
      };
    }
  } catch {
    // 
  }
  throw new CarrierError({
    code: CarrierErrorCode.MALFORMED_RESPONSE,
    message: "Invalid OAuth token response",
    detail: body.slice(0, 500),
  });
}

export interface CachedToken {
  accessToken: string;
  expiresAtMs: number;
}

export class UpsAuthClient {
  private readonly config: UpsAuthConfig;
  private readonly http: HttpClient;
  private cached: CachedToken | null = null;
  private acquirePromise: Promise<CachedToken> | null = null;

  constructor(config: UpsAuthConfig, http: HttpClient) {
    this.config = config;
    this.http = http;
  }

  async getValidToken(): Promise<string> {
    const now = Date.now();
    const bufferMs = this.config.refreshBufferSec * 1000;
    if (this.cached && this.cached.expiresAtMs - bufferMs > now) {
      return this.cached.accessToken;
    }
    const token = await this.acquireToken();
    return token.accessToken;
  }

  private async acquireToken(): Promise<CachedToken> {
    if (this.acquirePromise) {
      return this.acquirePromise;
    }
    this.acquirePromise = this.doAcquire();
    try {
      const result = await this.acquirePromise;
      this.cached = result;
      return result;
    } finally {
      this.acquirePromise = null;
    }
  }

  private async doAcquire(): Promise<CachedToken> {
    const basic = Buffer.from(
      `${this.config.clientId}:${this.config.clientSecret}`,
      "utf-8"
    ).toString("base64");

    const res = await this.http.send({
      method: "POST",
      url: this.config.oauthUrl,
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Authorization: `Basic ${basic}`,
        "x-merchant-id": this.config.clientId,
      },
      body: "grant_type=client_credentials",
    });

    if (res.status === 401) {
      throw new CarrierError({
        code: CarrierErrorCode.AUTH_FAILED,
        message: "UPS authentication failed: invalid credentials",
        httpStatus: 401,
        detail: res.body.slice(0, 500),
      });
    }

    if (res.status === 429) {
      throw new CarrierError({
        code: CarrierErrorCode.RATE_LIMITED,
        message: "UPS rate limit exceeded",
        httpStatus: 429,
      });
    }

    if (res.status < 200 || res.status >= 300) {
      throw new CarrierError({
        code: CarrierErrorCode.AUTH_FAILED,
        message: `UPS auth request failed with status ${res.status}`,
        httpStatus: res.status,
        detail: res.body.slice(0, 500),
      });
    }

    const parsed = parseTokenResponse(res.body);
    const expiresAtMs = Date.now() + parsed.expires_in * 1000;
    return { accessToken: parsed.access_token, expiresAtMs };
  }

  invalidate(): void {
    this.cached = null;
    this.acquirePromise = null;
  }
}
