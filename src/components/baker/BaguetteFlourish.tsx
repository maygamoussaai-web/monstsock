/**
 * Illustration signature du parcours d’authentification : le fournil s’allume,
 * la fournée prend sa couleur et la chaleur donne vie à la scène.
 * SVG/CSS only pour une animation fluide sans boucle JavaScript.
 */
export function BaguetteFlourish() {
  return (
    <div className="auth-oven-scene" aria-hidden="true">
      <svg className="auth-oven-art" viewBox="0 0 520 250" fill="none" role="presentation">
        <defs>
          <linearGradient id="oven-panel" x1="40" y1="10" x2="440" y2="240" gradientUnits="userSpaceOnUse">
            <stop stopColor="#3A251B" />
            <stop offset="1" stopColor="#1D1714" />
          </linearGradient>
          <linearGradient id="oven-metal" x1="258" y1="24" x2="411" y2="205" gradientUnits="userSpaceOnUse">
            <stop stopColor="#76513A" />
            <stop offset=".52" stopColor="#37271F" />
            <stop offset="1" stopColor="#251B17" />
          </linearGradient>
          <radialGradient id="oven-fire" cx="0" cy="0" r="1" gradientTransform="matrix(0 106 -113 0 324 142)" gradientUnits="userSpaceOnUse">
            <stop stopColor="#FFCB72" stopOpacity=".95" />
            <stop offset=".38" stopColor="#EC873C" stopOpacity=".7" />
            <stop offset="1" stopColor="#D95723" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="oven-loaf" x1="286" y1="111" x2="371" y2="159" gradientUnits="userSpaceOnUse">
            <stop stopColor="#F2C77D" />
            <stop offset=".5" stopColor="#D9944D" />
            <stop offset="1" stopColor="#A95229" />
          </linearGradient>
          <linearGradient id="oven-sweep" x1="245" y1="0" x2="420" y2="0" gradientUnits="userSpaceOnUse">
            <stop stopColor="white" stopOpacity="0" />
            <stop offset=".5" stopColor="#FFD697" stopOpacity=".35" />
            <stop offset="1" stopColor="white" stopOpacity="0" />
          </linearGradient>
          <filter id="oven-blur" x="182" y="20" width="276" height="226" colorInterpolationFilters="sRGB" filterUnits="userSpaceOnUse">
            <feGaussianBlur stdDeviation="16" />
          </filter>
          <clipPath id="oven-window"><rect x="223" y="18" width="225" height="204" rx="34" /></clipPath>
        </defs>

        <rect x=".75" y=".75" width="518.5" height="248.5" rx="24" fill="url(#oven-panel)" />
        <rect x=".75" y=".75" width="518.5" height="248.5" rx="24" stroke="#B9875D" strokeOpacity=".18" strokeWidth="1.5" />
        <path d="M26 44H494" stroke="#FFF1D7" strokeOpacity=".08" />
        <circle cx="34" cy="23" r="2.5" fill="#E2A95C" />
        <text x="46" y="27" fill="#E6C9A7" fontFamily="ui-sans-serif,system-ui" fontSize="9" fontWeight="650" letterSpacing="2.3">LE FOURNIL · AVANT L’AUBE</text>

        <g className="auth-scene-copy">
          <text x="32" y="91" fill="#F5EBDD" fontFamily="Georgia,serif" fontSize="26" letterSpacing="-.8">La chaleur</text>
          <text x="32" y="121" fill="#F5EBDD" fontFamily="Georgia,serif" fontSize="26" letterSpacing="-.8">du bon travail.</text>
          <path d="M33 145H130" stroke="#D99754" strokeOpacity=".65" />
          <text x="33" y="166" fill="#C9B6A0" fontFamily="ui-sans-serif,system-ui" fontSize="10" letterSpacing="1.25">VOTRE BOULANGERIE,</text>
          <text x="33" y="182" fill="#C9B6A0" fontFamily="ui-sans-serif,system-ui" fontSize="10" letterSpacing="1.25">EN PLEINE MAÎTRISE.</text>
        </g>

        <g clipPath="url(#oven-window)">
          <ellipse className="auth-scene-glow" cx="326" cy="136" rx="105" ry="92" fill="#EB7933" opacity=".25" filter="url(#oven-blur)" />
          <rect x="223" y="18" width="225" height="204" rx="34" fill="url(#oven-metal)" />
          <path d="M244 181V113C244 69 276 37 316 37C356 37 388 69 388 113V181" fill="#231713" stroke="#9D7454" strokeOpacity=".72" strokeWidth="2" />
          <path d="M258 179V116C258 80 283 53 316 53C349 53 374 80 374 116V179H258Z" fill="#281811" />
          <ellipse className="auth-scene-fire" cx="316" cy="143" rx="73" ry="53" fill="url(#oven-fire)" />
          <path className="auth-scene-flame auth-scene-flame-back" d="M273 160C270 145 289 139 286 121C301 132 307 140 305 151C314 142 314 130 327 117C327 136 344 142 340 159C336 175 320 180 305 177C288 176 277 171 273 160Z" fill="#E77935" fillOpacity=".52" />
          <path className="auth-scene-flame auth-scene-flame-front" d="M298 169C292 158 306 150 307 139C316 146 318 153 316 159C322 155 325 149 327 142C339 155 339 164 332 171C323 180 306 179 298 169Z" fill="#FFC96B" fillOpacity=".8" />
          <g className="auth-scene-loaf">
            <path d="M281 153C283 140 295 132 309 132H329C344 132 355 140 357 153L359 160H279L281 153Z" fill="url(#oven-loaf)" />
            <path d="M296 139L302 148M311 135L317 146M327 135L332 146M342 139L346 148" stroke="#7D3F24" strokeOpacity=".74" strokeWidth="2" strokeLinecap="round" />
            <path d="M288 153C300 145 339 145 351 153" stroke="#FFE0A0" strokeOpacity=".55" strokeWidth="1.4" strokeLinecap="round" />
          </g>
          <path className="auth-scene-heat auth-scene-heat-one" d="M289 120C283 112 296 106 290 97" stroke="#FFD79B" strokeOpacity=".55" strokeWidth="2" strokeLinecap="round" />
          <path className="auth-scene-heat auth-scene-heat-two" d="M321 115C315 106 328 100 322 91" stroke="#FFD79B" strokeOpacity=".48" strokeWidth="2" strokeLinecap="round" />
          <path className="auth-scene-heat auth-scene-heat-three" d="M348 120C342 112 355 106 349 97" stroke="#FFD79B" strokeOpacity=".55" strokeWidth="2" strokeLinecap="round" />
          <rect className="auth-scene-shine" x="224" y="18" width="62" height="204" fill="url(#oven-sweep)" />
        </g>
        <rect x="223.75" y="18.75" width="223.5" height="202.5" rx="33.25" stroke="#D8AD7A" strokeOpacity=".25" strokeWidth="1.5" />
        <path d="M238 193H432" stroke="#D9B48B" strokeOpacity=".14" />
        <path d="M252 204H418" stroke="#D9B48B" strokeOpacity=".08" />
        <circle className="auth-scene-spark auth-scene-spark-one" cx="276" cy="91" r="2" fill="#FFD89B" />
        <circle className="auth-scene-spark auth-scene-spark-two" cx="360" cy="79" r="1.5" fill="#FFD89B" />
        <circle className="auth-scene-spark auth-scene-spark-three" cx="367" cy="168" r="1.7" fill="#FFD89B" />
        <path d="M28 224H492" stroke="#FFF1D7" strokeOpacity=".07" />
        <text x="32" y="239" fill="#988472" fontFamily="ui-sans-serif,system-ui" fontSize="8" letterSpacing="1.5">GESTION PENSÉE POUR LES ARTISANS</text>
        <text x="451" y="239" fill="#D9A46C" fontFamily="ui-sans-serif,system-ui" fontSize="8" letterSpacing="1.5">MS · 01</text>
      </svg>
    </div>
  );
}
