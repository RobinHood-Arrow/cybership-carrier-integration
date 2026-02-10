import type { RateRequest, RateResponse } from "../domain/types.js";

export interface CarrierAdapter {
  readonly carrierId: string;
  getRates(request: RateRequest): Promise<RateResponse>;
}
