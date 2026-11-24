import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { RequestService } from '@/services/requests/request.service';
import { useAroggyaDex } from '@/hooks/useAroggyaDex';
import type { RequestItem, RequestStatus } from '@/types/database.types';

export const useRequestsQuery = () => {
  const queryClient = useQueryClient();
  const { recommendedPollingSec } = useAroggyaDex();

  // Droid-Dex Adaptive Polling: dynamically adapts query staleTime and polling rate
  // based on device battery, thermal state, and network bandwidth
  const pollingIntervalMs = Math.max(10, recommendedPollingSec) * 1000;

  const query = useQuery({
    queryKey: ['requests'],
    queryFn: () => RequestService.getRequests(),
    staleTime: pollingIntervalMs,
    refetchInterval: pollingIntervalMs
  });

  const createMutation = useMutation({
    mutationFn: (payload: Omit<RequestItem, 'id' | 'created_at' | 'updated_at'>) =>
      RequestService.createRequest(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['requests'] });
    }
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status, volunteerId }: { id: string; status: RequestStatus; volunteerId?: string | null }) =>
      RequestService.updateStatus(id, status, volunteerId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['requests'] });
    }
  });

  return {
    requests: query.data || [],
    isLoading: query.isLoading,
    isError: query.isError,
    createRequest: createMutation.mutateAsync,
    isCreating: createMutation.isPending,
    updateStatus: updateStatusMutation.mutateAsync,
    isUpdating: updateStatusMutation.isPending
  };
};
