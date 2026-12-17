import { PALETTE } from '@/art/palette';
import { Grove } from '@/world/shared/Grove';
import { beside } from '@/world/shared/keepsake';
import { giantCapGeometry, rockGeometry } from '@/world/shared/plantGeometry';

/** Stands either side of this world's portal in the Nexus. */
export function Keepsakes() {
  return (
    <>
      <Grove
        geometry={() =>
          giantCapGeometry(
            { light: PALETTE.alienCapLight, dark: PALETTE.alienCap, under: PALETTE.alienSoilLight },
            PALETTE.alienStem,
          )
        }
        items={[beside(-4, 0.4, 0.62, 1), beside(4.2, 1.3, 0.4, 2)]}
        solid="giantCap"
      />
      <Grove
        geometry={() => rockGeometry(PALETTE.alienRockLight, PALETTE.alienRock, PALETTE.alienSoilDeep)}
        items={[beside(4.6, -0.4, 0.8, 0.4)]}
        solid="rock"
      />
    </>
  );
}
