import { useFrame } from '@react-three/fiber';
import { DirectionalLight, HemisphereLight, Mesh, PerspectiveCamera, Scene, Sphere, Vector3, type WebGLRenderer } from 'three';
import { facetMaterial, radiantMaterial } from '@/art/materials';
import { PALETTE } from '@/art/palette';
import { FrameOrder } from '@/config/frameOrder';
import { usePanelStore } from '@/systems/session/panelStore';
import { useBagStore } from './bagStore';
import { createGear, items, type ItemId } from './equipment';

const SIZE = 240;
const FOV = 24;
const VIEW_FROM = new Vector3(0.55, 0.62, 1).normalize();

/** Draws one thing by itself on a clear background, and returns it as an image. */
function draw(gl: WebGLRenderer, item: ItemId): string | null {
  const gear = createGear(item);
  const scene = new Scene();
  const sun = new DirectionalLight(PALETTE.sunlight, 2.6);
  sun.position.set(-2, 4, 3);
  scene.add(new HemisphereLight(PALETTE.skylight, PALETTE.groundlight, 2.2), sun, new Mesh(gear.solid, facetMaterial));
  if (gear.glow) scene.add(new Mesh(gear.glow, radiantMaterial));

  gear.solid.computeBoundingSphere();
  const { center, radius } = gear.solid.boundingSphere ?? new Sphere(new Vector3(), 1);
  const screen = gl.domElement;
  const side = Math.min(screen.width, screen.height);
  const camera = new PerspectiveCamera(FOV, screen.width / screen.height, 0.01, 50);
  // Only the middle square is kept, and on a tall screen that is less than the view's height.
  const reach = (radius * 1.04) / Math.sin((FOV * Math.PI) / 360) / (side / screen.height);
  camera.position.copy(VIEW_FROM).multiplyScalar(reach).add(center);
  camera.lookAt(center);

  // The world is drawn over this later in the same frame, so it is never seen.
  gl.render(scene, camera);
  const paper = document.createElement('canvas');
  paper.width = paper.height = SIZE;
  const pen = paper.getContext('2d');
  pen?.drawImage(screen, (screen.width - side) / 2, (screen.height - side) / 2, side, side, 0, 0, SIZE, SIZE);
  gear.dispose();
  return pen && paper.toDataURL();
}

/** Draws pictures for the bag from the real models, one a frame, when it is opened. */
export function Portraits() {
  useFrame(({ gl }) => {
    const { found, portraits, setPortrait } = useBagStore.getState();
    if (usePanelStore.getState().open !== 'bag') return;
    const missing = found.find((item) => items.has(item) && portraits[item] === undefined);
    if (missing) setPortrait(missing, draw(gl, missing) ?? '');
  }, FrameOrder.photography);
  return null;
}
