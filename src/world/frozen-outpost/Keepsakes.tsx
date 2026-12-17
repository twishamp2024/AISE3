import { PALETTE } from '@/art/palette';
import { Grove } from '@/world/shared/Grove';
import { beside } from '@/world/shared/keepsake';
import { pineGeometry, rockGeometry } from '@/world/shared/plantGeometry';

/** Stands either side of this world's portal in the Nexus. */
export function Keepsakes() {
  return (
    <>
      <Grove
        geometry={() => pineGeometry(PALETTE.snowField, PALETTE.pine)}
        items={[beside(-4.2, 0.3, 0.8, 1), beside(4.4, 0.2, 0.62, 2)]}
        solid="pine"
      />
      <Grove
        geometry={() => rockGeometry(PALETTE.snowField, PALETTE.frostRock, PALETTE.snowShade)}
        items={[beside(3.6, 2.2, 0.5, 1)]}
        solid="rock"
      />
    </>
  );
}
