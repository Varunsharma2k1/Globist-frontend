import { useEffect, useState } from 'react';
import { getFact } from '../../../api/placeFacts';

/**
 * The fact a FactDetail screen shows. From Home: { facts, index } as given.
 * From a shared link: { factId }, loaded here (server, else bundled set).
 * → { facts, index, loading, missing }
 */
export function useLinkedFact(params = {}) {
  const given = params.facts;
  const [linked, setLinked] = useState(null); // [fact] once loaded
  const [loading, setLoading] = useState(!given && Boolean(params.factId));

  useEffect(() => {
    if (given || !params.factId) return undefined;
    let alive = true;
    getFact(params.factId)
      .then((f) => alive && setLinked(f ? [f] : []))
      .catch(() => alive && setLinked([]))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [given, params.factId]);

  const facts = given ?? linked ?? [];
  const index = given ? (params.index ?? 0) : 0;
  return { facts, index, loading, missing: !loading && !facts[index] };
}
