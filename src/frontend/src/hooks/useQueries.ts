import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useActor } from './useActor';
import { toast } from 'sonner';

export function useIsDiscountedUser(email: string | null) {
  const { actor, isFetching: actorFetching } = useActor();

  return useQuery<boolean>({
    queryKey: ['discountedUser', email],
    queryFn: async () => {
      if (!actor || !email) return false;
      return actor.isDiscountedUser(email);
    },
    enabled: !!actor && !actorFetching && !!email,
    retry: false,
  });
}

export function useGetPaypalConfig() {
  const { actor, isFetching: actorFetching } = useActor();

  return useQuery({
    queryKey: ['paypalConfig'],
    queryFn: async () => {
      if (!actor) throw new Error('Actor not available');
      return actor.getPaypalConfig('USD');
    },
    enabled: !!actor && !actorFetching,
    retry: false,
  });
}
