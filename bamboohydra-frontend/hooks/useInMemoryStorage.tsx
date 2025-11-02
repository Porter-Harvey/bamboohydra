import { useState } from 'react';
import { InMemoryStorage, LocalStorageAdapter, GenericStringStorage } from '@/fhevm/GenericStringStorage';

export function useInMemoryStorage(): { storage: GenericStringStorage } {
  const [storage] = useState(() => {
    // Use localStorage adapter if available
    if (typeof window !== 'undefined') {
      return new LocalStorageAdapter();
    }
    return new InMemoryStorage();
  });

  return { storage };
}

