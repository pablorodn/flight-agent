import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { getOffer } from "../../lib/duffel/getOffer.js";

export const calculateTripBudgetTool = tool(
  async ({ offerId, budget, additionalCosts }) => {
    // INVARIANTE: siempre refrescar precio con getOffer antes de calcular.
    // Las ofertas expiran ~30 min. Nunca usar el precio del offer request directamente.
    const offer = await getOffer(offerId);

    const flightCost = parseFloat(offer.totalAmount);
    const extra = additionalCosts ?? 0;
    const totalTripCost = flightCost + extra;
    const fitsBudget = totalTripCost <= budget;
    const remainingBudget = budget - totalTripCost;

    const result = {
      offerId: offer.id,
      flightCost: offer.totalAmount,
      taxAmount: offer.taxAmount,
      currency: offer.totalCurrency,
      additionalCosts: extra,
      totalTripCost: totalTripCost.toFixed(2),
      userBudget: budget,
      fitsBudget,
      remainingBudget: remainingBudget.toFixed(2),
      expiresAt: offer.expiresAt,
    };

    return JSON.stringify(result);
  },
  {
    name: "calculateTripBudget",
    description:
      "Refresca el precio actualizado de una oferta de vuelo y evalúa si el viaje completo cabe en el presupuesto del usuario. " +
      "Siempre usar después de searchFlights, con el ID de oferta obtenido. " +
      "Devuelve el desglose de costos y si el presupuesto es suficiente.",
    schema: z.object({
      offerId: z
        .string()
        .describe("ID de la oferta de vuelo obtenida con searchFlights"),
      budget: z
        .number()
        .describe(
          "Presupuesto total del usuario en la misma moneda que el vuelo"
        ),
      additionalCosts: z
        .number()
        .default(0)
        .describe(
          "Costos adicionales estimados del viaje: hotel, transporte u otros gastos. Por defecto: 0"
        ),
    }),
  }
);
