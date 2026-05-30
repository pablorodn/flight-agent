import { describe, it, expect, vi, beforeEach } from "vitest";
import { createOfferRequest } from "../../src/lib/duffel/createOfferRequest.js";
import { duffelFetch } from "../../src/lib/duffel/client.js";

vi.mock("../../src/lib/duffel/client.js", () => ({
  duffelFetch: vi.fn(),
}));

const mockFetch = vi.mocked(duffelFetch);

function makeOffer(id: string, totalAmount: string) {
  return {
    id,
    total_amount: totalAmount,
    total_currency: "EUR",
    tax_amount: "20.00",
    tax_currency: "EUR",
    base_amount: String(parseFloat(totalAmount) - 20),
    base_currency: "EUR",
    expires_at: "2026-07-01T10:00:00Z",
    slices: [],
    passengers: [{ id: "pas_mock_0001", type: "adult" as const }],
    owner: { iata_code: "ZZ", name: "Duffel Airways" },
  };
}

function makeOfferRequest(offers: ReturnType<typeof makeOffer>[]) {
  return {
    id: "orq_mock_0001",
    offers,
    slices: [],
    passengers: [],
    cabin_class: "economy",
  };
}

describe("createOfferRequest", () => {
  beforeEach(() => {
    mockFetch.mockReset();
  });

  it("devuelve ofertas ordenadas por precio ascendente (happy path)", async () => {
    mockFetch.mockResolvedValue(
      makeOfferRequest([
        makeOffer("off_mock_0002", "300.00"),
        makeOffer("off_mock_0001", "150.00"),
      ])
    );

    const result = await createOfferRequest({
      origin: "MAD",
      destination: "NRT",
      departureDate: "2026-07-01",
      passengers: 1,
    });

    expect(result).toHaveLength(2);
    expect(result[0].id).toBe("off_mock_0001");
    expect(result[1].id).toBe("off_mock_0002");
    expect(parseFloat(result[0].total_amount)).toBeLessThan(
      parseFloat(result[1].total_amount)
    );
  });

  it("construye correctamente 2 slices para ida y vuelta", async () => {
    mockFetch.mockResolvedValue(makeOfferRequest([]));

    await createOfferRequest({
      origin: "MAD",
      destination: "NRT",
      departureDate: "2026-07-01",
      returnDate: "2026-07-15",
      passengers: 1,
    });

    const [, options] = mockFetch.mock.calls[0] as [string, RequestInit];
    const body = JSON.parse(options.body as string) as {
      data: { slices: Array<{ origin: string; destination: string }> };
    };
    expect(body.data.slices).toHaveLength(2);
    expect(body.data.slices[0].origin).toBe("MAD");
    expect(body.data.slices[0].destination).toBe("NRT");
    expect(body.data.slices[1].origin).toBe("NRT");
    expect(body.data.slices[1].destination).toBe("MAD");
  });

  it("construye correctamente 1 slice para solo ida", async () => {
    mockFetch.mockResolvedValue(makeOfferRequest([]));

    await createOfferRequest({
      origin: "MAD",
      destination: "LHR",
      departureDate: "2026-07-01",
      passengers: 1,
    });

    const [, options] = mockFetch.mock.calls[0] as [string, RequestInit];
    const body = JSON.parse(options.body as string) as {
      data: { slices: unknown[] };
    };
    expect(body.data.slices).toHaveLength(1);
  });

  it("lanza error cuando Duffel devuelve error HTTP", async () => {
    mockFetch.mockRejectedValue(
      new Error("Duffel API error: 422 Unprocessable Entity")
    );

    await expect(
      createOfferRequest({
        origin: "MAD",
        destination: "NRT",
        departureDate: "2026-07-01",
        passengers: 1,
      })
    ).rejects.toThrow("Duffel API error");
  });

  it("devuelve array vacío cuando no hay ofertas disponibles", async () => {
    mockFetch.mockResolvedValue(makeOfferRequest([]));

    const result = await createOfferRequest({
      origin: "MAD",
      destination: "NRT",
      departureDate: "2026-07-01",
      passengers: 1,
    });

    expect(result).toHaveLength(0);
  });
});
