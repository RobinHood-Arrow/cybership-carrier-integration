import { describe, it, expect } from "vitest";
import { createStubHttp } from "../stub-http.js";
import { getTestConfig, sampleRateRequest, sampleUpsOAuthResponse, sampleUpsRateResponse } from "../helpers.js";
import { createUpsAdapter } from "../../src/carriers/ups/index.js";
import { RateShoppingService } from "../../src/service/rate-shopping.js";

describe("rate response parsing", () => {
  it("parses success into normalized RateQuote[]", async () => {
    const stub = createStubHttp([
      { status: 200, body: JSON.stringify(sampleUpsOAuthResponse) },
      { status: 200, body: JSON.stringify(sampleUpsRateResponse) },
    ]);
    const config = getTestConfig();
    const adapter = createUpsAdapter(config, stub);
    const service = new RateShoppingService([adapter]);

    const result = await service.getRates(sampleRateRequest);

    expect(result.quotes).toHaveLength(2);
    expect(result.quotes[0]).toEqual({
      carrierId: "ups",
      serviceCode: "03",
      serviceName: "Ground",
      amount: 12.5,
      currency: "USD",
    });
    expect(result.quotes[1]).toEqual({
      carrierId: "ups",
      serviceCode: "01",
      serviceName: "Next Day Air",
      amount: 28,
      currency: "USD",
    });
  });

  it("uses NegotiatedRateCharges when present", async () => {
    const responseWithNegotiated = {
      RateResponse: {
        RatedShipment: [
          {
            Service: { Code: "03", Description: "Ground" },
            TotalCharge: { MonetaryValue: "15.00", CurrencyCode: "USD" },
            NegotiatedRateCharges: { TotalCharge: { MonetaryValue: "13.25", CurrencyCode: "USD" } },
          },
        ],
      },
    };
    const stub = createStubHttp([
      { status: 200, body: JSON.stringify(sampleUpsOAuthResponse) },
      { status: 200, body: JSON.stringify(responseWithNegotiated) },
    ]);
    const config = getTestConfig();
    const adapter = createUpsAdapter(config, stub);
    const service = new RateShoppingService([adapter]);

    const result = await service.getRates(sampleRateRequest);

    expect(result.quotes[0].amount).toBe(13.25);
  });

  it("returns empty quotes when RatedShipment missing", async () => {
    const stub = createStubHttp([
      { status: 200, body: JSON.stringify(sampleUpsOAuthResponse) },
      { status: 200, body: JSON.stringify({ RateResponse: {} }) },
    ]);
    const config = getTestConfig();
    const adapter = createUpsAdapter(config, stub);
    const service = new RateShoppingService([adapter]);

    const result = await service.getRates(sampleRateRequest);

    expect(result.quotes).toEqual([]);
  });
});
