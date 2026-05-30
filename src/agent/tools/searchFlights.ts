import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { createOfferRequest } from "../../lib/duffel/createOfferRequest.js";

export const searchFlightsTool = tool(
  async ({ origin, destination, departureDate, returnDate, passengers, cabinClass }) => {
    const offers = await createOfferRequest({
      origin,
      destination,
      departureDate,
      returnDate,
      passengers,
      cabinClass,
    });

    if (offers.length === 0) {
      return "No se encontraron vuelos disponibles para los parámetros indicados.";
    }

    const cheapest = offers[0];
    const outboundSlice = cheapest.slices[0];
    const outboundFirstSeg = outboundSlice?.segments?.[0];
    const outboundLastSeg =
      outboundSlice?.segments?.[(outboundSlice.segments?.length ?? 1) - 1];

    const result: Record<string, unknown> = {
      offerId: cheapest.id,
      totalAmount: cheapest.total_amount,
      currency: cheapest.total_currency,
      airline: cheapest.owner.name,
      airlineCode: cheapest.owner.iata_code,
      outboundDeparture: outboundFirstSeg?.departing_at ?? null,
      outboundArrival: outboundLastSeg?.arriving_at ?? null,
    };

    const inboundSlice = cheapest.slices[1];
    if (inboundSlice) {
      const inboundFirstSeg = inboundSlice.segments?.[0];
      const inboundLastSeg =
        inboundSlice.segments?.[inboundSlice.segments.length - 1];
      result.inboundDeparture = inboundFirstSeg?.departing_at ?? null;
      result.inboundArrival = inboundLastSeg?.arriving_at ?? null;
    }

    return JSON.stringify(result);
  },
  {
    name: "searchFlights",
    description:
      "Busca vuelos disponibles y devuelve la oferta más barata con su ID, precio, aerolínea y fechas. " +
      "Usar cuando el usuario quiera buscar vuelos o conocer precios. " +
      "El ID de oferta obtenido se usa después en calculateTripBudget.",
    schema: z.object({
      origin: z
        .string()
        .describe('Código IATA del aeropuerto de origen. Ejemplo: "MAD" para Madrid Barajas'),
      destination: z
        .string()
        .describe('Código IATA del aeropuerto de destino. Ejemplo: "NRT" para Tokio Narita'),
      departureDate: z
        .string()
        .describe("Fecha de salida en formato YYYY-MM-DD"),
      returnDate: z
        .string()
        .optional()
        .describe(
          "Fecha de regreso en formato YYYY-MM-DD. Incluir solo para vuelos de ida y vuelta"
        ),
      passengers: z
        .number()
        .int()
        .min(1)
        .describe("Número de pasajeros adultos"),
      cabinClass: z
        .enum(["economy", "premium_economy", "business", "first"])
        .optional()
        .describe("Clase de cabina. Por defecto: economy"),
    }),
  }
);
