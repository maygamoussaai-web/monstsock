import { Wheat } from "lucide-react";

/** MonStock’s original grain-to-baguette animation, refreshed for the login page. */
export function BaguetteFlourish() {
  return (
    <div className="auth-grain-story" aria-hidden="true">
      <div className="auth-grain-story-heading">
        <span className="auth-grain-story-mark"><Wheat className="h-4 w-4" strokeWidth={1.8} /></span>
        <div>
          <p className="auth-grain-story-kicker">LE FOURNIL, BIEN PILOTÉ</p>
          <p className="auth-grain-story-title">Chaque grain compte.</p>
        </div>
      </div>

      <svg className="auth-grain-story-art" viewBox="0 0 520 150" fill="none" role="presentation">
        <defs>
          <linearGradient id="auth-baguette-crust" x1="132" y1="58" x2="393" y2="108" gradientUnits="userSpaceOnUse">
            <stop stopColor="#E9B46D" />
            <stop offset=".48" stopColor="#C77A3D" />
            <stop offset="1" stopColor="#A9552B" />
          </linearGradient>
          <linearGradient id="auth-baguette-glaze" x1="155" y1="65" x2="367" y2="75" gradientUnits="userSpaceOnUse">
            <stop stopColor="#FFF2D7" stopOpacity=".08" />
            <stop offset=".52" stopColor="#FFF2D7" stopOpacity=".62" />
            <stop offset="1" stopColor="#FFF2D7" stopOpacity=".04" />
          </linearGradient>
        </defs>

        <ellipse className="auth-grain-story-glow" cx="260" cy="83" rx="160" ry="48" />
        <ellipse cx="260" cy="112" rx="132" ry="9" fill="#70401F" fillOpacity=".09" />

        <path className="auth-grain-story-steam auth-grain-story-steam-one" d="M220 55c-8-11 8-14 0-26" />
        <path className="auth-grain-story-steam auth-grain-story-steam-two" d="M258 50c-8-11 8-14 0-26" />
        <path className="auth-grain-story-steam auth-grain-story-steam-three" d="M296 55c-8-11 8-14 0-26" />

        <g className="auth-grain-story-pieces">
          <ellipse className="auth-grain-piece" style={{ "--grain-x": "-105px", "--grain-y": "-39px" } as React.CSSProperties} cx="260" cy="82" rx="12" ry="9" />
          <ellipse className="auth-grain-piece" style={{ "--grain-x": "98px", "--grain-y": "-32px" } as React.CSSProperties} cx="260" cy="82" rx="11" ry="8" />
          <ellipse className="auth-grain-piece" style={{ "--grain-x": "-70px", "--grain-y": "42px" } as React.CSSProperties} cx="260" cy="82" rx="10" ry="8" />
          <ellipse className="auth-grain-piece" style={{ "--grain-x": "75px", "--grain-y": "39px" } as React.CSSProperties} cx="260" cy="82" rx="10" ry="8" />
          <ellipse className="auth-grain-piece" style={{ "--grain-x": "-12px", "--grain-y": "-62px" } as React.CSSProperties} cx="260" cy="82" rx="9" ry="7" />
          <ellipse className="auth-grain-piece" style={{ "--grain-x": "28px", "--grain-y": "57px" } as React.CSSProperties} cx="260" cy="82" rx="8" ry="6" />
        </g>

        <g className="auth-grain-story-burst">
          <path d="M260 45v-9M260 119v-9M223 82h-9M306 82h-9M234 56l-6-6M292 108l-6-6M286 56l6-6M228 108l6-6" />
          <circle cx="260" cy="82" r="20" />
        </g>

        <g className="auth-grain-story-baguette">
          <path className="auth-grain-story-baguette-body" d="M124 82c8-16 20-24 37-24h198c17 0 29 8 37 24-8 16-20 24-37 24H161c-17 0-29-8-37-24Z" />
          <path d="M145 73c11-8 20-10 31-9M343 63c11 1 20 4 30 11" stroke="#FFE8B9" strokeOpacity=".65" strokeWidth="2" strokeLinecap="round" />
          <path d="M179 63c5 7 5 16 0 25M222 60c6 8 6 20 0 30M265 60c6 8 6 20 0 30M308 60c6 8 6 20 0 30M350 63c5 7 5 16 0 25" stroke="#79401F" strokeOpacity=".7" strokeWidth="3" strokeLinecap="round" />
          <path d="M151 73c39-12 179-12 218 0" stroke="url(#auth-baguette-glaze)" strokeWidth="5" strokeLinecap="round" />
        </g>
      </svg>

      <p className="auth-grain-story-caption">Jusqu’à la dernière baguette.</p>
    </div>
  );
}
