import { MeshLambertMaterial } from 'three';

/** Separate from the shared material, because only the explorer gets hidden. */
export const explorerMaterial = new MeshLambertMaterial({ vertexColors: true });

/**
 * Hides the body when the camera is at or near the eyes. Drawing is switched
 * off in the material, not the mesh, so the shadow stays on the ground.
 */
export function setExplorerVisible(visible: boolean): void {
  explorerMaterial.colorWrite = visible;
  explorerMaterial.depthWrite = visible;
}
