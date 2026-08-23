import type { Transform } from '../domain';

export interface PlacementTransformResolution {
  readonly transform: Transform;
  readonly valid: boolean;
  readonly message?: string;
}

export type PlacementTransformResolver = (
  id: string,
  transform: Transform,
  snapActive: boolean,
) => PlacementTransformResolution;

/**
 * Runs the same placement resolver used by mouse-up and immediately applies
 * its resolved transform to the preview object. Invalid previews are still
 * shown at the resolved position; mouse-up owns the decision to revert them.
 */
export function applyPlacementPreview(
  id: string,
  transform: Transform,
  snapActive: boolean,
  resolver: PlacementTransformResolver | undefined,
  apply: (resolved: Transform) => void,
): PlacementTransformResolution | undefined {
  if (!resolver) return undefined;
  const resolved = resolver(id, transform, snapActive);
  apply(resolved.transform);
  return resolved;
}
