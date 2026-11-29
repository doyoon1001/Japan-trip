/**
 * API types matching backend schemas (schemas.py)
 */

export interface PlaceBase {
  name: string;
  day: number;
  visit_order: number;
  description?: string | null;
  latitude: number;
  longitude: number;
}

export interface PlaceCreate extends PlaceBase {}

export interface PlaceUpdate {
  name?: string | null;
  day?: number | null;
  visit_order?: number | null;
  description?: string | null;
  latitude?: number | null;
  longitude?: number | null;
}

export interface PlaceOut extends PlaceBase {
  id: number;
  trip_id: number;
}

export interface TripBase {
  title: string;
  destination: string;
  start_date?: string | null; // ISO Date YYYY-MM-DD
  end_date?: string | null;   // ISO Date YYYY-MM-DD
  days: number;
  theme?: string | null;
  itinerary?: string | null;
}

export interface TripCreate extends TripBase {
  places?: PlaceCreate[];
}

export interface TripUpdate {
  title?: string | null;
  destination?: string | null;
  start_date?: string | null;
  end_date?: string | null;
  days?: number | null;
  theme?: string | null;
  itinerary?: string | null;
  places?: PlaceCreate[] | null; // 생략(undefined), 빈배열([]), 전체교체(값)
}

export interface TripOut extends TripBase {
  id: number;
  created_at: string;
  updated_at: string;
  places: PlaceOut[];
}

export interface TripListItem {
  id: number;
  title: string;
  destination: string;
  start_date?: string | null;
  end_date?: string | null;
  days: number;
  theme?: string | null;
  created_at: string;
  place_count: number;
}

export interface ItineraryRequest {
  destination: string;
  days: number;
  theme: string;
}

export interface ItineraryResponse {
  itinerary: string;
}

export interface ItinerarySaveRequest extends TripCreate {}
