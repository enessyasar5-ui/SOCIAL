import { useQuery } from '@tanstack/react-query';
import { api } from './api';

/**
 * Özellik bayrakları (backend: app.features.<ad>). Listede olmayan özellik AÇIK sayılır.
 * Kullanım: `const chatOn = useFeature('chat');`  — tüm özellikler: docs/features/README.md
 */
export function useFeatures() {
  return useQuery({
    queryKey: ['features'],
    queryFn: async () => (await api.get<Record<string, boolean>>('/api/features')).data,
    staleTime: 5 * 60_000,
  });
}

export function useFeature(name: string): boolean {
  const { data } = useFeatures();
  return data?.[name] !== false;
}
