import { describe, it, expect } from "vitest";
import { createStubHttp } from "../stub-http.js";
import { getTestConfig, sampleRateRequest, sampleUpsOAuthResponse, sampleUpsRateResponse } from "../helpers.js";
import { createUpsAdapter } from "../../src/carriers/ups/index.js";
import { RateShoppingService } from "../../src/service/rate-shopping.js";

describe("auth token lifecycle", () => {
  it("acquires token on first request and reuses on second", async () => {
    const stub = createStubHttp([
      { status: 200, body: JSON.stringify(sampleUpsOAuthResponse) },
      { status: 200, body: JSON.stringify(sampleUpsRateResponse) },
      { status: 200, body: JSON.stringify(sampleUpsRateResponse) },
    ]);
    const config = getTestConfig();
    const adapter = createUpsAdapter(config, stub);
    const service = new RateShoppingService([adapter]);

    await service.getRates(sampleRateRequest);
    await service.getRates(sampleRateRequest);

    expect(stub.requests).toHaveLength(3);
    expect(stub.requests[0].url).toContain("/oauth/token");
    expect(stub.requests[1].headers?.Authorization).toBe("Bearer test-token-123");
    expect(stub.requests[2].headers?.Authorization).toBe("Bearer test-token-123");
  });

  it("refetches token after 401 on rating call", async () => {
    const firstToken = { ...sampleUpsOAuthResponse, access_token: "token-1", expires_in: 3600 };
    const secondToken = { ...sampleUpsOAuthResponse, access_token: "token-2", expires_in: 3600 };
    const stub = createStubHttp([
      { status: 200, body: JSON.stringify(firstToken) },
      { status: 401, body: "{}" },
      { status: 200, body: JSON.stringify(secondToken) },
      { status: 200, body: JSON.stringify(sampleUpsRateResponse) },
    ]);
    const config = getTestConfig();
    const adapter = createUpsAdapter(config, stub);
    const service = new RateShoppingService([adapter]);

    await expect(service.getRates(sampleRateRequest)).rejects.toMatchObject({
      code: "AUTH_FAILED",
      httpStatus: 401,
    });

    await service.getRates(sampleRateRequest);

    expect(stub.requests).toHaveLength(4);
    expect(stub.requests[2].url).toContain("/oauth/token");
    expect(stub.requests[3].headers?.Authorization).toBe("Bearer token-2");
  });

  it("throws AUTH_FAILED on OAuth 401", async () => {
    const stub = createStubHttp([{ status: 401, body: "{}" }]);
    const config = getTestConfig();
    const adapter = createUpsAdapter(config, stub);
    const service = new RateShoppingService([adapter]);

    await expect(service.getRates(sampleRateRequest)).rejects.toMatchObject({
      code: "AUTH_FAILED",
      httpStatus: 401,
    });
  });
});
