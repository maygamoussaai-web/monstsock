/** Signature graphique MonStock : une lecture claire de l'activité du fournil. */
export function BaguetteFlourish() {
  return (
    <div className="auth-ledger-scene" aria-hidden="true">
      <svg className="auth-ledger-art" viewBox="0 0 520 220" fill="none" role="presentation">
        <rect x=".75" y=".75" width="518.5" height="218.5" rx="18" fill="var(--color-card)" fillOpacity=".72" />
        <rect x=".75" y=".75" width="518.5" height="218.5" rx="18" stroke="var(--color-border)" />
        <path d="M28 42H492" stroke="var(--color-border)" />
        <circle cx="31" cy="22" r="3" fill="var(--color-accent)" />
        <text x="42" y="26" className="auth-ledger-kicker">VOTRE ACTIVITÉ, EN UN COUP D’ŒIL</text>
        <text x="30" y="76" className="auth-ledger-title">Chaque décision compte.</text>
        <text x="30" y="99" className="auth-ledger-subtitle">La production devient plus lisible, jour après jour.</text>

        <g className="auth-ledger-chart">
          <path d="M30 174H489" stroke="var(--color-border)" />
          <path d="M30 151H489M30 128H489" stroke="var(--color-border)" strokeOpacity=".52" strokeDasharray="2 6" />
          <rect className="auth-ledger-bar auth-ledger-bar-one" x="56" y="151" width="22" height="23" rx="4" fill="var(--color-accent)" fillOpacity=".25" />
          <rect className="auth-ledger-bar auth-ledger-bar-two" x="91" y="137" width="22" height="37" rx="4" fill="var(--color-accent)" fillOpacity=".4" />
          <rect className="auth-ledger-bar auth-ledger-bar-three" x="126" y="143" width="22" height="31" rx="4" fill="var(--color-accent)" fillOpacity=".58" />
          <path className="auth-ledger-line" d="M178 158C222 158 222 140 259 140S303 125 340 130S389 105 427 108S458 95 475 88" stroke="var(--color-accent)" strokeWidth="2.5" strokeLinecap="round" />
          <circle className="auth-ledger-point" cx="475" cy="88" r="5" fill="var(--color-accent)" />
          <circle cx="475" cy="88" r="10" stroke="var(--color-accent)" strokeOpacity=".28" />
        </g>
        <text x="56" y="194" className="auth-ledger-label">PRODUCTION</text>
        <text x="225" y="194" className="auth-ledger-label">COÛTS</text>
        <text x="405" y="194" className="auth-ledger-label">MARGE</text>
        <path d="M30 206H490" stroke="var(--color-border)" strokeOpacity=".65" />
        <text x="30" y="215" className="auth-ledger-foot">MONSTOCK  /  GESTION POUR BOULANGERIES</text>
      </svg>
    </div>
  );
}
