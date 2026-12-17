import { MeshBasicMaterial, MeshLambertMaterial } from 'three';

/** Separate from the shared material, because only the explorer gets hidden. */
export const explorerMaterial = new MeshLambertMaterial({ vertexColors: true });
/** The same for anything they carry that shines. */
export const explorerGlowMaterial = new MeshBasicMaterial({ vertexColors: true });

/**
 * Hides the body when the camera is at or near the eyes. Drawing is switched
 * off in the material, not the mesh, so the shadow stays on the ground.
 */
export function setExplorerVisible(visible: boolean): void {
  for (const material of [explorerMaterial, explorerGlowMaterial]) {
    material.colorWrite = visible;
    material.depthWrite = visible;
  }
}
