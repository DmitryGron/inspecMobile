import { useState, useEffect } from 'react';

import { objectsService } from '@/services/objects.service';
import type { InspectionObject } from '@/types/api';

export function useObjectsCache() {
  const [objectsMap, setObjectsMap] = useState<Map<number, InspectionObject>>(new Map());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const PAGE = 100;
    async function fetchAll() {
      const all: InspectionObject[] = [];
      let offset = 0;
      while (true) {
        const page = await objectsService.list(PAGE, offset);
        all.push(...page);
        if (page.length < PAGE) break;
        offset += PAGE;
      }
      setObjectsMap(new Map(all.map((o) => [o.id, o])));
      setLoading(false);
    }
    fetchAll().catch(() => setLoading(false));
  }, []);

  return { objectsMap, loading };
}
