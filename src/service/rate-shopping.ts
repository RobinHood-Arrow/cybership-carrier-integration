import type { CarrierAdapter } from "../carriers/types.js";
import type { RateRequest, RateResponse } from "../domain/types.js";
import { rateRequestSchema } from "../domain/validation.js";
import { CarrierError, CarrierErrorCode } from "../errors.js";

export class RateShoppingService {
  constructor(private readonly carriers: CarrierAdapter[]) {}

  async getRates(request: RateRequest): Promise<RateResponse> {
    const parsed = rateRequestSchema.safeParse(request);
    if (!parsed.success) {
      const msg = parsed.error.errors.map((e) => `${e.path.join(".")}: ${e.message}`).join("; ");
      throw new CarrierError({
        code: CarrierErrorCode.VALIDATION,
        message: `Invalid rate request: ${msg}`,
      });
    }

    if (this.carriers.length === 0) {
      throw new CarrierError({
        code: CarrierErrorCode.UNKNOWN,
        message: "No carriers configured",
      });
    }

    const carrier = this.carriers[0];
    return carrier.getRates(parsed.data as RateRequest);
  }
}
