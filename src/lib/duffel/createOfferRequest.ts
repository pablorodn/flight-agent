import { duffelFetch } from "./client.js";
import type { Offer, OfferRequest } from "./types.js";

export interface SearchParams {
  origin: string;
  destination: string;
  departureDate: string;
  returnDate?: string;
  passengers: number;
  cabinClass?: "economy" | "premium_economy" | "business" | "first";
}

export async function createOfferRequest(params: SearchParams): Promise<Offer[]> {
  const slices: Array<{ origin: string; destination: string; departure_date: string }> = [
    {
      origin: params.origin,
      destination: params.destination,
      departure_date: params.departureDate,
    },
  ];

  if (params.returnDate) {
    slices.push({
      origin: params.destination,
      destination: params.origin,
      departure_date: params.returnDate,
    });
  }

  const passengers = Array.from({ length: params.passengers }, () => ({
    type: "adult" as const,
  }));

  const offerRequest = await duffelFetch<OfferRequest>(
    "/air/offer_requests?return_offers=true",
    {
      method: "POST",
      body: JSON.stringify({
        data: {
          slices,
          passengers,
          cabin_class: params.cabinClass ?? "economy",
        },
      }),
    }
  );

  const offers = offerRequest.offers ?? [];

  return offers.sort(
    (a, b) => parseFloat(a.total_amount) - parseFloat(b.total_amount)
  );
}
