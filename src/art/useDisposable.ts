import { useEffect, useState } from 'react';

/**
 * Creates a GPU resource once and frees it when the component unmounts, so
 * leaving a place releases everything built for it.
 */
export function useDisposable<T extends { dispose(): void }>(create: () => T): T {
  const [resource] = useState(create);
  useEffect(() => () => resource.dispose(), [resource]);
  return resource;
}
