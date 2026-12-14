export function SignalWaves() {
  return (
    <svg className="waves" viewBox="0 0 740 180" preserveAspectRatio="none" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="wave">
          <stop stopColor="#376dff" stopOpacity="0" />
          <stop offset=".32" stopColor="#408dff" stopOpacity=".7" />
          <stop offset=".64" stopColor="#74d2ff" />
          <stop offset="1" stopColor="#82acff" />
        </linearGradient>
        <radialGradient id="glow">
          <stop stopColor="#3bc4ff" />
          <stop offset="1" stopColor="#1884ff" stopOpacity="0" />
        </radialGradient>
        <pattern id="dot-grid" width="16" height="16" patternUnits="userSpaceOnUse">
          <circle cx="1" cy="1" r=".8" fill="#a7dfff" opacity=".32" />
        </pattern>
      </defs>
      <rect width="740" height="180" fill="url(#dot-grid)" />
      <g stroke="url(#wave)" strokeWidth=".8">
        {Array.from({length: 35}, (_, i) =>
          <path key={i} opacity={.27 + i * .009} d={`M0 ${166 + i * 2} C210 ${168 - i * 2} 240 ${-65 + i * 7} 430 ${75 + i * 2.6} S660 ${247 - i * 9} 790 ${-45 + i * 5}`} />
        )}
        {Array.from({length: 18}, (_, i) =>
          <path key={i} opacity=".35" d={`M30 ${46 - i * 2} C270 ${70 + i * 5} 320 ${282 - i * 4} 470 ${131 - i * 2} S675 ${62 + i * 5} 760 ${128 + i * 3}`} />
        )}
      </g>
      {[[265,76],[475,121],[616,44],[690,145]].map(([x,y]) =>
        <g key={x} transform={`translate(${x} ${y})`}>
          <circle r="16" fill="url(#glow)" opacity=".75" />
          <circle r="2.7" fill="white" />
        </g>
      )}
      <g fill="#76c6ff">
        <circle cx="342" cy="32" r="3" /><circle cx="370" cy="149" r="2" />
        <circle cx="548" cy="21" r="2" /><circle cx="232" cy="124" r="1.5" />
        <circle cx="723" cy="79" r="2" />
      </g>
    </svg>
  )
}

export function EmptyArt({ billing }: { billing: boolean }) {
  const id = billing ? 'billing' : 'logs'
  return (
    <svg viewBox="0 0 180 128" className="empty-art" aria-hidden="true" fill="none">
      <defs>
        <linearGradient id={id + 'paper'} x2=".4" y2="1">
          <stop stopColor="#fff" /><stop offset="1" stopColor="#f3f7ff" />
        </linearGradient>
        <linearGradient id={id + 'face'} x2=".3" y2="1">
          <stop stopColor="#e3edff"/><stop offset="1" stopColor="#b6cefa" />
        </linearGradient>
      </defs>
      <circle cx="90" cy="62" r="52" fill="#f2f6fe" />
      <ellipse cx="90" cy="109" rx="52" ry="4" fill="#e8f0fd" />
      <path d="M20 78h9m-4.5-4.5v9M139 29h10m-5-5v10" stroke="#9fbff6" strokeWidth="2" strokeLinecap="round" />
      <circle cx="40" cy="32" r="2.5" fill="#c6dcff" />
      <circle cx="156" cy="65" r="2.5" fill="#b8d4ff" />
      <circle cx="149" cy="94" r="1.5" fill="#96b6f1" />
      <g strokeLinejoin="round" strokeWidth="1.6" stroke="#90b2f1" strokeLinecap="round">
        {billing ?
          <>
            <path d="M53 103V25q0-5 5-5h58q5 0 5 5v71L108 107l-10-7-11 7-11-7-11 7-6-4" fill={`url(#${id}face)`} transform="translate(3 2)" />
            <path d="M53 107V25q0-5 5-5h51q5 0 5 5v82l-10-7-10 7-10-7-11 7-10-7z" fill={`url(#${id}paper)`} />
            <path d="M66 36h23" strokeWidth="4" />
            <path d="M66 48h35M66 57h21m9 0h5M66 66h16m14 0h5M66 84h21" strokeWidth="3" stroke="#bdd2fa" />
            <path d="M65 75h35" strokeDasharray="3 4" />
            <circle cx="115" cy="87" r="22" fill={`url(#${id}face)`} />
            <circle cx="115" cy="87" r="17" fill="#edf4ff" stroke="#a6c3f9" />
            <path d="M120 80h-7a3.5 3.5 0 000 7h4a3.5 3.5 0 010 7h-7m5-17v20" strokeWidth="2.5" />
          </> :
          <>
            <path d="M45 98l-5-49a6 6 0 016-7h24l8 8h47q6 0 6 6v43" fill="#abc7fa" />
            <g transform="rotate(-9 90 54)">
              <rect x="60" y="29" width="55" height="62" rx="4" fill="#e6efff" />
            </g>
            <g transform="rotate(7 100 44)">
              <path d="M69 85V29a4 4 0 014-4h38l13 13v47" fill={`url(#${id}paper)`} />
              <path d="M111 25v10q0 3 3 3h10" fill="#dae8ff" />
              <path d="M80 40h18m-18 9h32m-32 9h25" strokeWidth="3.5" stroke="#bad0f7" />
            </g>
            <path d="M46 101l-6-33q-1-6 5-6h91q6 0 5 6l-7 33q-1 6-8 6H54q-7 0-8-6Z" fill={`url(#${id}face)`} />
            <path d="M79 76h23" stroke="white" strokeWidth="4" />
          </>
        }
      </g>
    </svg>
  )
}
