import { describe, it, expect } from "vitest";
import { createStubHttp } from "../stub-http.js";
import { getTestConfig, sampleRateRequest, sampleUpsOAuthResponse } from "../helpers.js";
import { createUpsAdapter } from "../../src/carriers/ups/index.js";
import { RateShoppingService } from "../../src/service/rate-shopping.js";
import { CarrierError } from "../../src/errors.js";

const authThen = (response: { status: number; body: string }) => [
  { status: 200, body: JSON.stringify(sampleUpsOAuthResponse) },
  response,
];

describe("error handling", () => {
  it("VALIDATION for invalid rate request", async () => {
    const stub = createStubHttp([]);
    const config = getTestConfig();
    const adapter = createUpsAdapter(config, stub);
    const service = new RateShoppingService([adapter]);

    await expect(
      service.getRates({ ...sampleRateRequest, origin: { ...sampleRateRequest.origin, countryCode: "" } })
    ).rejects.toMatchObject({ code: "VALIDATION" });
    expect(stub.requests).toHaveLength(0);
  });

  it("BAD_REQUEST on 400", async () => {
    const stub = createStubHttp(
      authThen({ status: 400, body: JSON.stringify({ response: { errors: [{ message: "Invalid address" }] } }) })
    );
    const config = getTestConfig();
    const adapter = createUpsAdapter(config, stub);
    const service = new RateShoppingService([adapter]);

    await expect(service.getRates(sampleRateRequest)).rejects.toMatchObject({
      code: "BAD_REQUEST",
      httpStatus: 400,
    });
  });

  it("SERVER_ERROR on 500", async () => {
    const stub = createStubHttp(authThen({ status: 500, body: "error" }));
    const config = getTestConfig();
    const adapter = createUpsAdapter(config, stub);
    const service = new RateShoppingService([adapter]);

    await expect(service.getRates(sampleRateRequest)).rejects.toMatchObject({
      code: "SERVER_ERROR",
      httpStatus: 500,
    });
  });

  it("RATE_LIMITED on 429", async () => {
    const stub = createStubHttp(authThen({ status: 429, body: "{}" }));
    const config = getTestConfig();
    const adapter = createUpsAdapter(config, stub);
    const service = new RateShoppingService([adapter]);

    await expect(service.getRates(sampleRateRequest)).rejects.toMatchObject({
      code: "RATE_LIMITED",
      httpStatus: 429,
    });
  });

  it("MALFORMED_RESPONSE on invalid JSON in rate response", async () => {
    const stub = createStubHttp(authThen({ status: 200, body: "not json" }));
    const config = getTestConfig();
    const adapter = createUpsAdapter(config, stub);
    const service = new RateShoppingService([adapter]);

    await expect(service.getRates(sampleRateRequest)).rejects.toMatchObject({
      code: "MALFORMED_RESPONSE",
    });
  });

  it("MALFORMED_RESPONSE when OAuth response lacks access_token", async () => {
    const stub = createStubHttp([{ status: 200, body: JSON.stringify({ invalid: true }) }]);
    const config = getTestConfig();
    const adapter = createUpsAdapter(config, stub);
    const service = new RateShoppingService([adapter]);

    await expect(service.getRates(sampleRateRequest)).rejects.toMatchObject({
      code: "MALFORMED_RESPONSE",
    });
  });

  it("TIMEOUT when request throws", async () => {
    const stub = {
      requests: [] as { url: string }[],
      async send(req: { url: string }) {
        this.requests.push(req);
        if (req.url.includes("/oauth/token")) {
          return { status: 200, headers: {}, body: JSON.stringify({ access_token: "t", expires_in: 3600 }) };
        }
        throw new Error("Request timeout");
      },
    };
    const config = getTestConfig();
    const adapter = createUpsAdapter(config, stub as any);
    const service = new RateShoppingService([adapter]);

    await expect(service.getRates(sampleRateRequest)).rejects.toMatchObject({ code: "TIMEOUT" });
  });

  it("CarrierError has toJSON", async () => {
    const stub = createStubHttp(authThen({ status: 400, body: "{}" }));
    const config = getTestConfig();
    const adapter = createUpsAdapter(config, stub);
    const service = new RateShoppingService([adapter]);

    try {
      await service.getRates(sampleRateRequest);
    } catch (e) {
      expect(e).toBeInstanceOf(CarrierError);
      const json = (e as CarrierError).toJSON();
      expect(json.code).toBe("BAD_REQUEST");
      expect(json.message).toBeDefined();
    }
  });
});
