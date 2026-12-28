type PaperPlaneFlightProps = {
  active: boolean;
  origin: { x: number; y: number } | null;
};

/** Avion lié au centre de la carte, puis lancé dans le viewport. */
export function PaperPlaneFlight({ active, origin }: PaperPlaneFlightProps) {
  if (!active || !origin) return null;

  return (
    <div
      className="auth-plane-flight"
      style={{ left: origin.x, top: origin.y }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 160 104" fill="none" role="presentation">
        <path className="auth-plane-shadow" d="m15 53 130-27-43 39-17 31L15 53Z" />
        <path className="auth-plane-wing-back" d="m15 53 130-27-43 39-40-5-47-7Z" />
        <path className="auth-plane-wing-front" d="m15 53 47 7 23 36L15 53Z" />
        <path className="auth-plane-fold" d="m15 53 87 12-17 31-8-36-62-7Z" />
        <path className="auth-plane-highlight" d="m25 52 105-21-31 30" />
        <g className="auth-plane-trail">
          <path d="M4 58 29 61" />
          <path d="M7 66 27 68" />
          <path d="M12 73 28 74" />
        </g>
      </svg>
    </div>
  );
}
