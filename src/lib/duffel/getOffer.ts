import { duffelFetch } from "./client.js";
import type { Offer } from "./types.js";

export interface OfferDetails {
  id: string;
  totalAmount: string;
  totalCurrency: string;
  taxAmount: string | null;
  taxCurrency: string | null;
  expiresAt: string;
}

export async function getOffer(offerId: string): Promise<OfferDetails> {
  const offer = await duffelFetch<Offer>(`/air/offers/${offerId}`);

  return {
    id: offer.id,
    totalAmount: offer.total_amount,
    totalCurrency: offer.total_currency,
    taxAmount: offer.tax_amount,
    taxCurrency: offer.tax_currency,
    expiresAt: offer.expires_at,
  };
}
