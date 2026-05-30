import { describe, it, expect, vi, beforeEach } from "vitest";
import { calculateTripBudgetTool } from "../src/agent/tools/calculateTripBudget.js";
import { getOffer } from "../src/lib/duffel/getOffer.js";

vi.mock("../src/lib/duffel/getOffer.js", () => ({
  getOffer: vi.fn(),
}));

const mockGetOffer = vi.mocked(getOffer);

const mockOfferDetails = {
  id: "off_mock_0000",
  totalAmount: "350.00",
  totalCurrency: "EUR",
  taxAmount: "45.00",
  taxCurrency: "EUR",
  expiresAt: "2026-07-01T10:00:00Z",
};

describe("calculateTripBudgetTool", () => {
  beforeEach(() => {
    mockGetOffer.mockReset();
  });

  it("siempre llama a getOffer antes de calcular (invariante)", async () => {
    mockGetOffer.mockResolvedValue(mockOfferDetails);

    await calculateTripBudgetTool.invoke({
      offerId: "off_mock_0000",
      budget: 1000,
      additionalCosts: 0,
    });

    expect(mockGetOffer).toHaveBeenCalledOnce();
    expect(mockGetOffer).toHaveBeenCalledWith("off_mock_0000");
  });

  it("evalúa correctamente que el viaje cabe en el presupuesto", async () => {
    mockGetOffer.mockResolvedValue(mockOfferDetails);

    const output = await calculateTripBudgetTool.invoke({
      offerId: "off_mock_0000",
      budget: 600,
      additionalCosts: 200,
    });
    const result = JSON.parse(output) as Record<string, unknown>;

    // flightCost (350) + additionalCosts (200) = totalTripCost (550) <= budget (600)
    expect(result.flightCost).toBe("350.00");
    expect(result.additionalCosts).toBe(200);
    expect(result.totalTripCost).toBe("550.00");
    expect(result.userBudget).toBe(600);
    expect(result.fitsBudget).toBe(true);
    expect(result.remainingBudget).toBe("50.00");
  });

  it("evalúa correctamente que el viaje no cabe en el presupuesto", async () => {
    mockGetOffer.mockResolvedValue(mockOfferDetails);

    const output = await calculateTripBudgetTool.invoke({
      offerId: "off_mock_0000",
      budget: 400,
      additionalCosts: 200,
    });
    const result = JSON.parse(output) as Record<string, unknown>;

    // flightCost (350) + additionalCosts (200) = totalTripCost (550) > budget (400)
    expect(result.totalTripCost).toBe("550.00");
    expect(result.fitsBudget).toBe(false);
    expect(result.remainingBudget).toBe("-150.00");
  });

  it("propaga el error cuando el refresco de precio falla", async () => {
    mockGetOffer.mockRejectedValue(new Error("Duffel API error: 404 Not Found"));

    await expect(
      calculateTripBudgetTool.invoke({
        offerId: "off_mock_0000",
        budget: 1000,
        additionalCosts: 0,
      })
    ).rejects.toThrow("Duffel API error");
  });
});
