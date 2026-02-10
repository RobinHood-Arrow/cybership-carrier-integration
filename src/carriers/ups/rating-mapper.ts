import type { Address, Package, RateRequest } from "../../domain/types.js";
import type { RateQuote } from "../../domain/types.js";

function toUpsAddress(addr: Address, role: "Shipper" | "ShipTo" | "ShipFrom") {
  const lines: string[] = [addr.addressLine1];
  if (addr.addressLine2) lines.push(addr.addressLine2);
  if (addr.addressLine3) lines.push(addr.addressLine3);
  const address: Record<string, unknown> = {
    AddressLine: lines,
    City: addr.city,
    PostalCode: addr.postalCode,
    CountryCode: addr.countryCode,
  };
  if (addr.stateProvinceCode) address.StateProvinceCode = addr.stateProvinceCode;
  if (role === "ShipTo" && addr.residential) address.ResidentialAddressIndicator = "Y";

  const result: Record<string, unknown> = { Address: address };
  if (addr.name) result.Name = addr.name;
  return result;
}

function toUpsPackage(pkg: Package) {
  return {
    PackagingType: { Code: "02", Description: "Package" },
    Dimensions: {
      UnitOfMeasurement: { Code: "IN", Description: "Inches" },
      Length: String(Math.round(pkg.lengthInches)),
      Width: String(Math.round(pkg.widthInches)),
      Height: String(Math.round(pkg.heightInches)),
    },
    PackageWeight: {
      UnitOfMeasurement: { Code: "LBS", Description: "Pounds" },
      Weight: String(pkg.weightLbs),
    },
  };
}

export function buildUpsRateRequestBody(req: RateRequest): unknown {
  const shipment: Record<string, unknown> = {
    Shipper: toUpsAddress(req.origin, "Shipper"),
    ShipTo: toUpsAddress(req.destination, "ShipTo"),
    ShipFrom: toUpsAddress(req.origin, "ShipFrom"),
    PaymentDetails: {
      ShipmentCharge: [{ Type: "01", BillShipper: { AccountNumber: "" } }],
    },
    NumOfPieces: "1",
    Package: toUpsPackage(req.package),
  };
  if (req.serviceLevel) {
    shipment.Service = { Code: req.serviceLevel, Description: "Service" };
  }

  return {
    RateRequest: {
      Request: { TransactionReference: { CustomerContext: "RateRequest" } },
      Shipment: shipment,
    },
  };
}

interface UpsRatedShipment {
  Service?: { Code?: string; Description?: string };
  TotalCharge?: { MonetaryValue?: string; CurrencyCode?: string };
  NegotiatedRateCharges?: {
    TotalCharge?: { MonetaryValue?: string; CurrencyCode?: string };
  };
}

interface UpsRateResponseWrapper {
  RateResponse?: {
    RatedShipment?: UpsRatedShipment | UpsRatedShipment[];
  };
}

export function parseUpsRateResponse(body: string, carrierId: string): RateQuote[] {
  let data: unknown;
  try {
    data = JSON.parse(body);
  } catch {
    throw new Error("Malformed JSON response");
  }

  const wrapper = data as UpsRateResponseWrapper;
  const ratedShipment = wrapper?.RateResponse?.RatedShipment;
  if (!ratedShipment) return [];

  const list = Array.isArray(ratedShipment) ? ratedShipment : [ratedShipment];
  const quotes: RateQuote[] = [];

  for (const ship of list) {
    const serviceCode = ship.Service?.Code ?? "";
    const serviceName = ship.Service?.Description ?? (serviceCode || "Unknown");
    const totalCharge = ship.NegotiatedRateCharges?.TotalCharge ?? ship.TotalCharge;
    const value = totalCharge?.MonetaryValue;
    const currency = totalCharge?.CurrencyCode ?? "USD";
    if (value !== undefined && value !== null && value !== "") {
      const amount = parseFloat(String(value));
      if (Number.isFinite(amount)) {
        quotes.push({ carrierId, serviceCode, serviceName, amount, currency });
      }
    }
  }

  return quotes;
}
