export { RateShoppingService } from "./service/rate-shopping.js";
export type { RateRequest, RateResponse, RateQuote, Address, Package } from "./domain/types.js";
export { CarrierError, CarrierErrorCode } from "./errors.js";
export type { CarrierErrorDetails } from "./errors.js";
export { loadConfig } from "./config/index.js";
export type { Config } from "./config/index.js";
export { createUpsAdapter } from "./carriers/ups/index.js";
export type { CarrierAdapter } from "./carriers/types.js";
