import { describe, it, expect, vi, beforeEach } from "vitest";
import { searchFlightsTool } from "../src/agent/tools/searchFlights.js";
import { createOfferRequest } from "../src/lib/duffel/createOfferRequest.js";

vi.mock("../src/lib/duffel/createOfferRequest.js", () => ({
  createOfferRequest: vi.fn(),
}));

const mockCreateOfferRequest = vi.mocked(createOfferRequest);

function makeOffer(id: string, totalAmount: string) {
  return {
    id,
    total_amount: totalAmount,
    total_currency: "EUR",
    tax_amount: "45.00",
    tax_currency: "EUR",
    base_amount: String(parseFloat(totalAmount) - 45),
    base_currency: "EUR",
    expires_at: "2026-07-01T10:00:00Z",
    slices: [
      {
        id: "sli_mock_0001",
        origin: { iata_code: "MAD", name: "Madrid Barajas" },
        destination: { iata_code: "NRT", name: "Tokio Narita" },
        duration: "PT14H",
        segments: [
          {
            id: "seg_mock_0001",
            origin: { iata_code: "MAD", name: "Madrid Barajas" },
            destination: { iata_code: "NRT", name: "Tokio Narita" },
            departing_at: "2026-07-01T08:00:00",
            arriving_at: "2026-07-02T10:00:00",
            marketing_carrier: { iata_code: "ZZ", name: "Duffel Airways" },
            operating_carrier: { iata_code: "ZZ", name: "Duffel Airways" },
            duration: "PT14H",
            passengers: [],
          },
        ],
      },
    ],
    passengers: [{ id: "pas_mock_0001", type: "adult" as const }],
    owner: { iata_code: "ZZ", name: "Duffel Airways" },
  };
}

const BASE_PARAMS = {
  origin: "MAD",
  destination: "NRT",
  departureDate: "2026-07-01",
  passengers: 1,
};

describe("searchFlightsTool", () => {
  beforeEach(() => {
    mockCreateOfferRequest.mockReset();
  });

  it("invoca createOfferRequest con los parámetros correctos y devuelve la oferta más barata (happy path)", async () => {
    mockCreateOfferRequest.mockResolvedValue([
      makeOffer("off_mock_0001", "150.00"),
      makeOffer("off_mock_0002", "300.00"),
    ]);

    const output = await searchFlightsTool.invoke(BASE_PARAMS);
    const result = JSON.parse(output) as Record<string, unknown>;

    expect(mockCreateOfferRequest).toHaveBeenCalledWith({
      origin: "MAD",
      destination: "NRT",
      departureDate: "2026-07-01",
      returnDate: undefined,
      passengers: 1,
      cabinClass: undefined,
    });

    expect(result.offerId).toBe("off_mock_0001");
    expect(result.totalAmount).toBe("150.00");
    expect(result.currency).toBe("EUR");
    expect(result.airline).toBe("Duffel Airways");
    expect(result.airlineCode).toBe("ZZ");
    expect(result.outboundDeparture).toBe("2026-07-01T08:00:00");
    expect(result.outboundArrival).toBe("2026-07-02T10:00:00");
  });

  it("devuelve mensaje claro cuando no hay vuelos disponibles", async () => {
    mockCreateOfferRequest.mockResolvedValue([]);

    const output = await searchFlightsTool.invoke(BASE_PARAMS);

    expect(output).toContain("No se encontraron vuelos disponibles");
  });

  it("propaga el error cuando la búsqueda falla", async () => {
    mockCreateOfferRequest.mockRejectedValue(
      new Error("Duffel API error: 422 Unprocessable Entity")
    );

    await expect(searchFlightsTool.invoke(BASE_PARAMS)).rejects.toThrow(
      "Duffel API error"
    );
  });

  it("propaga el error cuando los parámetros de entrada son inválidos o incompletos", async () => {
    mockCreateOfferRequest.mockRejectedValue(
      new Error("Duffel API error: 422 Unprocessable Entity")
    );

    await expect(
      searchFlightsTool.invoke({ ...BASE_PARAMS, passengers: 0 })
    ).rejects.toThrow();
  });
});
