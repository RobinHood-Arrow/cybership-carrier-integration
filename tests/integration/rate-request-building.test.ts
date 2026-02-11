import { describe, it, expect } from "vitest";
import { createStubHttp } from "../stub-http.js";
import { getTestConfig, sampleRateRequest, sampleUpsOAuthResponse, sampleUpsRateResponse } from "../helpers.js";
import { createUpsAdapter } from "../../src/carriers/ups/index.js";
import { RateShoppingService } from "../../src/service/rate-shopping.js";

describe("rate request building", () => {
  it("builds correct UPS body for single service (Rate)", async () => {
    const stub = createStubHttp([
      { status: 200, body: JSON.stringify(sampleUpsOAuthResponse) },
      { status: 200, body: JSON.stringify(sampleUpsRateResponse) },
    ]);
    const config = getTestConfig();
    const adapter = createUpsAdapter(config, stub);
    const service = new RateShoppingService([adapter]);

    await service.getRates({ ...sampleRateRequest, serviceLevel: "03" });

    expect(stub.requests).toHaveLength(2);
    const ratingRequest = stub.requests[1];
    expect(ratingRequest.url).toContain("/rating/v2409/Rate");
    expect(ratingRequest.method).toBe("POST");
    const body = JSON.parse(ratingRequest.body ?? "{}");
    expect(body.RateRequest.Shipment.Shipper.Address.City).toBe("Timonium");
    expect(body.RateRequest.Shipment.ShipTo.Address.PostalCode).toBe("30005");
    expect(body.RateRequest.Shipment.Service).toEqual({ Code: "03", Description: "Service" });
    expect(body.RateRequest.Shipment.Package.Dimensions.Length).toBe("5");
    expect(body.RateRequest.Shipment.Package.PackageWeight.Weight).toBe("1");
  });

  it("builds Shop request when serviceLevel omitted", async () => {
    const stub = createStubHttp([
      { status: 200, body: JSON.stringify(sampleUpsOAuthResponse) },
      { status: 200, body: JSON.stringify(sampleUpsRateResponse) },
    ]);
    const config = getTestConfig();
    const adapter = createUpsAdapter(config, stub);
    const service = new RateShoppingService([adapter]);

    await service.getRates(sampleRateRequest);

    const ratingRequest = stub.requests[1];
    expect(ratingRequest.url).toContain("/rating/v2409/Shop");
    const body = JSON.parse(ratingRequest.body ?? "{}");
    expect(body.RateRequest.Shipment.Service).toBeUndefined();
  });
});
