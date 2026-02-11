# Carrier Integration Service

TypeScript service that wraps the UPS Rating API for shipping rates. Built so we can add more carriers (FedEx, USPS, DHL) or more UPS operations (labels, tracking) without rewriting existing code.

## Design

**Rate shopping** – Callers use `RateRequest` (origin, destination, package, optional `serviceLevel`) and get back normalized `RateQuote[]` (carrierId, serviceCode, serviceName, amount, currency). No UPS-specific types leak. If `serviceLevel` is set we call UPS with Rate (single service); otherwise Shop (all services).

**Auth** – UPS OAuth 2.0 client credentials. We POST to the token endpoint with Basic auth and `grant_type=client_credentials`. Token is cached and reused until close to expiry (`UPS_TOKEN_REFRESH_BUFFER_SEC`), then we refresh. One in-flight acquire so we don’t hammer the auth endpoint. On 401 from the Rating API we invalidate the cache so the next call gets a new token.

**Extensibility** – `CarrierAdapter` has `carrierId` and `getRates(request)`. UPS is one adapter; adding FedEx is a new adapter, no changes to UPS. All HTTP goes through an injectable `HttpClient` so tests stub it and we never need a real API key in CI.

**Config** – `loadConfig()` reads env and returns typed `Config`. Secrets and URLs come from env only (see `.env.example`).

**Validation** – Zod schemas for the rate request. Service validates before calling any carrier. Invalid input throws `CarrierError` with code `VALIDATION`.

**Errors** – `CarrierError` with `code`, `message`, optional `detail` and `httpStatus`. We map 4xx/5xx, timeout, network, malformed response to specific codes. Nothing swallowed; callers can use `toJSON()` for logging or API responses.

## Run

Node 18+.

```bash
npm install
npm run test
npm run build
```

For live UPS you need credentials. Copy `.env.example` to `.env`, set `UPS_CLIENT_ID` and `UPS_CLIENT_SECRET`. Then:

```ts
import { loadConfig, createUpsAdapter, RateShoppingService } from "cybership-carrier-integration";

const config = loadConfig(process.env as Record<string, string>);
const ups = createUpsAdapter(config);
const service = new RateShoppingService([ups]);

const result = await service.getRates({
  origin: { addressLine1: "123 Main St", city: "Timonium", stateProvinceCode: "MD", postalCode: "21093", countryCode: "US" },
  destination: { addressLine1: "456 Oak Ave", city: "Alpharetta", stateProvinceCode: "GA", postalCode: "30005", countryCode: "US" },
  package: { lengthInches: 5, widthInches: 5, heightInches: 5, weightLbs: 1 },
});
console.log(result.quotes);
```

Tests use a stub HTTP client and predefined UPS-style responses; no API key required.

## Env vars

See `.env.example`. Required for live: `UPS_CLIENT_ID`, `UPS_CLIENT_SECRET`. Optional: `UPS_BASE_URL`, `UPS_OAUTH_URL`, `UPS_RATING_VERSION`, `CARRIER_HTTP_TIMEOUT_MS`, `UPS_TOKEN_REFRESH_BUFFER_SEC`.

## If I had more time

- Call multiple carriers in parallel and merge quotes.
- Retry on 5xx/timeout with backoff.
- Stricter types for UPS response (e.g. from OpenAPI spec).
- Small CLI or HTTP endpoint to hit the service for manual testing with real credentials.
