export interface Place {
  iata_code: string;
  name: string;
  type?: string;
  city_name?: string;
  time_zone?: string;
}

export interface Carrier {
  iata_code: string;
  name: string;
}

export interface SegmentPassenger {
  passenger_id: string;
  cabin_class: string;
  cabin_class_marketing_name?: string;
}

export interface Segment {
  id: string;
  origin: Place;
  destination: Place;
  departing_at: string;
  arriving_at: string;
  marketing_carrier: Carrier;
  operating_carrier: Carrier;
  duration: string | null;
  passengers: SegmentPassenger[];
}

export interface Slice {
  id: string;
  origin: Place;
  destination: Place;
  duration: string | null;
  segments: Segment[];
}

export interface Passenger {
  id: string;
  type: "adult" | "child" | "infant_without_seat";
  age?: number;
}

export interface Offer {
  id: string;
  total_amount: string;
  total_currency: string;
  tax_amount: string | null;
  tax_currency: string | null;
  base_amount: string;
  base_currency: string;
  expires_at: string;
  slices: Slice[];
  passengers: Passenger[];
  owner: Carrier;
}

export interface OfferRequest {
  id: string;
  offers: Offer[];
  slices: Array<{
    origin: string;
    destination: string;
    departure_date: string;
  }>;
  passengers: Array<{ type: string; age?: number }>;
  cabin_class: string;
}
