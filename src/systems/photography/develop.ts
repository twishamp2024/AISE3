import type { Camera, Scene, WebGLRenderer } from 'three';
import { frameOn, PICTURE } from './framing';

/** Draws the scene and copies what the viewfinder shows into a picture. */
export function develop(gl: WebGLRenderer, scene: Scene, camera: Camera): Promise<Blob> {
  // A drawn frame is only readable until the browser shows it, so draw it now.
  gl.render(scene, camera);
  const screen = gl.domElement;
  const { x, y, width, height } = frameOn(screen.width, screen.height);
  const scale = Math.min(1, PICTURE.maxWidth / width);

  const paper = document.createElement('canvas');
  paper.width = Math.round(width * scale);
  paper.height = Math.round(height * scale);
  const pen = paper.getContext('2d');
  if (!pen) return Promise.reject(new Error('No 2D canvas is available.'));
  pen.imageSmoothingQuality = 'high';
  pen.drawImage(screen, x, y, width, height, 0, 0, paper.width, paper.height);

  return new Promise((resolve, reject) => {
    paper.toBlob(
      (picture) => (picture ? resolve(picture) : reject(new Error('The picture came out empty.'))),
      'image/jpeg',
      PICTURE.quality,
    );
  });
}
