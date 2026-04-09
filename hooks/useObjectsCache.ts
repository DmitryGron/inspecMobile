import { useState, useEffect } from 'react';

import { objectsService } from '@/services/objects.service';
import type { InspectionObject } from '@/types/api';

export function useObjectsCache() {
  const [objectsMap, setObjectsMap] = useState<Map<number, InspectionObject>>(new Map());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    objectsService
      .list(100, 0)
      .then(({ data }) => {
        setObjectsMap(new Map(data.map((o) => [o.id, o])));
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  return { objectsMap, loading };
}
