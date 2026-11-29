/**
 * TanStack Query hooks for trips and itinerary generation:
 * useTrips, useTrip, useCreateTrip, useUpdateTrip, useDeleteTrip, useGenerateItinerary, useSaveItinerary
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  getTrips,
  getTrip,
  createTrip,
  updateTrip,
  deleteTrip,
  generateItinerary,
  saveGeneratedItinerary,
} from '../../api/client';
import type {
  TripCreate,
  TripUpdate,
  ItineraryRequest,
  ItinerarySaveRequest,
} from '../../types/api';

export const tripKeys = {
  all: ['trips'] as const,
  lists: () => [...tripKeys.all, 'list'] as const,
  detail: (id: number) => [...tripKeys.all, 'detail', id] as const,
};

export function useTrips() {
  return useQuery({
    queryKey: tripKeys.lists(),
    queryFn: getTrips,
  });
}

export function useTrip(id: number, enabled = true) {
  return useQuery({
    queryKey: tripKeys.detail(id),
    queryFn: () => getTrip(id),
    enabled: enabled && !!id && !isNaN(id),
  });
}

export function useCreateTrip() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: TripCreate) => createTrip(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: tripKeys.all });
    },
  });
}

export function useUpdateTrip() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: TripUpdate }) => updateTrip({ id, data }),
    onSuccess: (updatedTrip) => {
      queryClient.invalidateQueries({ queryKey: tripKeys.all });
      queryClient.setQueryData(tripKeys.detail(updatedTrip.id), updatedTrip);
    },
  });
}

export function useDeleteTrip() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => deleteTrip(id),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: tripKeys.all });
      queryClient.removeQueries({ queryKey: tripKeys.detail(id) });
    },
  });
}

export function useGenerateItinerary() {
  return useMutation({
    mutationFn: (data: ItineraryRequest) => generateItinerary(data),
  });
}

export function useSaveItinerary() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: ItinerarySaveRequest) => saveGeneratedItinerary(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: tripKeys.all });
    },
  });
}
