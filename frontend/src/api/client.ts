/**
 * Axios client setup with baseURL and FastAPI error normalization interceptor.
 */

import axios, { AxiosError } from 'axios';
import type {
  TripListItem,
  TripOut,
  TripCreate,
  TripUpdate,
  ItineraryRequest,
  ItineraryResponse,
  ItinerarySaveRequest,
} from '../types/api';

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:8000',
  headers: {
    'Content-Type': 'application/json',
  },
});

// 요청 인터셉터: 인증 토큰 자동 주입 (localStorage)
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// 응답 인터셉터: FastAPI 에러 정규화
apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<{ detail?: string | Array<{ loc: (string | number)[]; msg: string }> }>) => {
    if (error.response) {
      const data = error.response.data;
      let message = `HTTP Error ${error.response.status}`;

      if (data?.detail) {
        if (typeof data.detail === 'string') {
          message = data.detail;
        } else if (Array.isArray(data.detail)) {
          message = data.detail.map((err) => `${err.loc.join('.')}: ${err.msg}`).join(', ');
        }
      }
      return Promise.reject(new Error(message));
    }
    return Promise.reject(new Error(error.message || 'Network error'));
  }
);

// Trip & Itinerary API functions
export async function getTrips(): Promise<TripListItem[]> {
  const response = await apiClient.get<TripListItem[]>('/trips');
  return response.data;
}

export async function getTrip(id: number): Promise<TripOut> {
  const response = await apiClient.get<TripOut>(`/trips/${id}`);
  return response.data;
}

export async function createTrip(data: TripCreate): Promise<TripOut> {
  const response = await apiClient.post<TripOut>('/trips', data);
  return response.data;
}

export async function updateTrip({ id, data }: { id: number; data: TripUpdate }): Promise<TripOut> {
  const response = await apiClient.put<TripOut>(`/trips/${id}`, data);
  return response.data;
}

export async function deleteTrip(id: number): Promise<void> {
  await apiClient.delete(`/trips/${id}`);
}

export async function generateItinerary(data: ItineraryRequest): Promise<ItineraryResponse> {
  const response = await apiClient.post<ItineraryResponse>('/generate-itinerary', data);
  return response.data;
}

export async function saveGeneratedItinerary(data: ItinerarySaveRequest): Promise<TripOut> {
  const response = await apiClient.post<TripOut>('/generate-itinerary/save', data);
  return response.data;
}
