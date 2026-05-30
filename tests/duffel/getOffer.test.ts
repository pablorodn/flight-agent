import { describe, it, expect, vi, beforeEach } from "vitest";
import { getOffer } from "../../src/lib/duffel/getOffer.js";
import { duffelFetch } from "../../src/lib/duffel/client.js";

vi.mock("../../src/lib/duffel/client.js", () => ({
  duffelFetch: vi.fn(),
}));

const mockFetch = vi.mocked(duffelFetch);

const mockOffer = {
  id: "off_mock_0000",
  total_amount: "350.00",
  total_currency: "EUR",
  tax_amount: "45.00",
  tax_currency: "EUR",
  base_amount: "305.00",
  base_currency: "EUR",
  expires_at: "2026-07-01T10:00:00Z",
  slices: [],
  passengers: [{ id: "pas_mock_0001", type: "adult" as const }],
  owner: { iata_code: "ZZ", name: "Duffel Airways" },
};

describe("getOffer", () => {
  beforeEach(() => {
    mockFetch.mockReset();
  });

  it("devuelve precio actualizado, impuestos y expires_at (happy path)", async () => {
    mockFetch.mockResolvedValue(mockOffer);

    const result = await getOffer("off_mock_0000");

    expect(result.id).toBe("off_mock_0000");
    expect(result.totalAmount).toBe("350.00");
    expect(result.totalCurrency).toBe("EUR");
    expect(result.taxAmount).toBe("45.00");
    expect(result.taxCurrency).toBe("EUR");
    expect(result.expiresAt).toBe("2026-07-01T10:00:00Z");
  });

  it("llama al endpoint correcto con el ID de oferta", async () => {
    mockFetch.mockResolvedValue(mockOffer);

    await getOffer("off_mock_0000");

    expect(mockFetch).toHaveBeenCalledWith("/air/offers/off_mock_0000");
  });

  it("lanza error cuando Duffel devuelve error HTTP", async () => {
    mockFetch.mockRejectedValue(new Error("Duffel API error: 404 Not Found"));

    await expect(getOffer("off_mock_0000")).rejects.toThrow("Duffel API error");
  });

  it("lanza error cuando el ID de oferta no existe", async () => {
    mockFetch.mockRejectedValue(new Error("Duffel API error: 404 Not Found"));

    await expect(getOffer("off_mock_inexistente")).rejects.toThrow();
  });
});
