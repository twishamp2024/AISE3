import { useEffect, useRef } from 'react';
import { useVehicleStore, vehicleState } from '@/systems/vehicles/vehicleStore';

/** Says where the explorer is being carried, and veils the moment the place changes. */
export function RideStatus() {
  const ride = useVehicleStore((state) => state.ride);
  const veil = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!ride) return;
    let frame = 0;
    const draw = () => {
      if (veil.current) veil.current.style.opacity = String(vehicleState.veil);
      if (bar.current) bar.current.style.transform = `scaleX(${vehicleState.progress})`;
      frame = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(frame);
  }, [ride]);

  if (!ride) return null;
  return (
    <>
      <div ref={veil} className="ride-veil" aria-hidden="true" />
      <div className="ride-status" role="status">
        <p>{ride.label}</p>
        <span className="ride-progress" aria-hidden="true">
          <span ref={bar} />
        </span>
      </div>
    </>
  );
}
