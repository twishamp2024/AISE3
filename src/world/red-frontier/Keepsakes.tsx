import { PALETTE } from '@/art/palette';
import { Grove } from '@/world/shared/Grove';
import { beside } from '@/world/shared/keepsake';
import { cactusGeometry, rockGeometry } from '@/world/shared/plantGeometry';

/** Stands either side of this world's portal in the Nexus. */
export function Keepsakes() {
  return (
    <>
      <Grove
        geometry={() => cactusGeometry(PALETTE.cactusLight, PALETTE.cactus)}
        items={[beside(-3.8, 0.8, 0.95, 0.5), beside(4.5, 2, 0.6, 2)]}
      />
      <Grove
        geometry={() => rockGeometry(PALETTE.rustLight, PALETTE.mesa, PALETTE.rustDeep)}
        items={[beside(4, 0.3, 0.95, 1), beside(-4.9, 2.1, 0.5, 2)]}
        solid="rock"
      />
    </>
  );
}
