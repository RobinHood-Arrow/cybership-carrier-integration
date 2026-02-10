export const CarrierErrorCode = {
  VALIDATION: "VALIDATION",
  AUTH_FAILED: "AUTH_FAILED",
  RATE_LIMITED: "RATE_LIMITED",
  NOT_FOUND: "NOT_FOUND",
  BAD_REQUEST: "BAD_REQUEST",
  SERVER_ERROR: "SERVER_ERROR",
  TIMEOUT: "TIMEOUT",
  NETWORK: "NETWORK",
  MALFORMED_RESPONSE: "MALFORMED_RESPONSE",
  UNKNOWN: "UNKNOWN",
} as const;

export type CarrierErrorCode = (typeof CarrierErrorCode)[keyof typeof CarrierErrorCode];

export interface CarrierErrorDetails {
  code: CarrierErrorCode;
  message: string;
  detail?: string;
  httpStatus?: number;
}

export class CarrierError extends Error {
  readonly code: CarrierErrorCode;
  readonly detail?: string;
  readonly httpStatus?: number;

  constructor(details: CarrierErrorDetails) {
    super(details.message);
    this.name = "CarrierError";
    this.code = details.code;
    this.detail = details.detail;
    this.httpStatus = details.httpStatus;
    Object.setPrototypeOf(this, CarrierError.prototype);
  }

  toJSON(): CarrierErrorDetails {
    return {
      code: this.code,
      message: this.message,
      detail: this.detail,
      httpStatus: this.httpStatus,
    };
  }
}
