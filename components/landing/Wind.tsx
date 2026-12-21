// A small, scalable illustration shared by the cover and sample workspace.
export function Wind() {
  return (
    <svg
      viewBox="0 0 500 212"
      className="w-full"
      role="img"
      aria-label="Wind turbines on a coastal ridge at sunset"
    >
      <defs>
        <linearGradient id="sky" x2="0" y2="1">
          <stop stopColor="#99d5ce" />
          <stop offset=".85" stopColor="#fff1ca" />
        </linearGradient>
        <linearGradient id="hills" x2=".7" y2=".8">
          <stop stopColor="#69b7a2" />
          <stop offset="1" stopColor="#07625d" />
        </linearGradient>
        <pattern
          id="fields"
          width="6"
          height="4"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(-21)"
        >
          <path d="M0 0h6" stroke="#e9f8b3" strokeWidth="1.6" />
        </pattern>
        <g id="turbine">
          <path fill="#fdf9e8" d="M-2 0h4l3 105h-10Z" />
          <path fill="#5f948a" d="M1 0h1l3 105h-3Z" />
          {[0, 120, 240].map((r) => (
            <path
              key={r}
              transform={"rotate(" + r + ")"}
              fill="#fffdf7"
              stroke="#477f79"
              strokeWidth=".55"
              d="M-1 1 -4 -20Q-3 -43 1 -69Q4 -41 2 -24L1 1Z"
            />
          ))}
          <circle r="4" fill="#fffdf9" stroke="#508c80" strokeWidth=".8" />
        </g>
      </defs>
      <path fill="url(#sky)" d="M0 0h500v212H0z" />
      <circle cx="364" cy="86" r="53" fill="#ffb35a" />
      <g
        fill="none"
        stroke="#fff9d7"
        strokeWidth="2"
        opacity=".7"
        strokeLinecap="round"
      >
        <path d="M0 64h75m-33-7h56m221 36h125m-28 8h77m-178-51h34m-52 6h40m-158-18h34" />
      </g>
      <path
        fill="#97bca4"
        d="m0 145 75-26 41 10 128-32 110 41 112-23 34 8v89H0Z"
      />
      <path fill="#71ac9b" d="M0 90q48-4 101 23t152 20q120-26 247-27v106H0Z" />
      <path fill="#e9d584" d="M0 140q94-37 225-2t275-12v86H0Z" />
      <g stroke="#24615f" fill="none" strokeWidth="1.6" strokeLinecap="round">
        <path d="M225 49q5-2 8 2 2-5 8-5m8-17q5 0 7 3 3-4 7-4m-8 31q4-1 6 2 1-4 5-5" />
      </g>
      <use
        href="#turbine"
        transform="translate(61 91) scale(.55) rotate(-.1)"
      />
      <use href="#turbine" transform="translate(146 77) scale(1.02)" />
      <use href="#turbine" transform="translate(287 91) scale(.64)" />
      <use href="#turbine" transform="translate(444 84) scale(.47)" />
      <path
        fill="url(#hills)"
        d="M0 145q63-13 206 9c95 15 169-38 294-32v90H0Z"
      />
      <path
        fill="url(#fields)"
        opacity=".65"
        d="M0 145q63-13 206 9l45 4L0 206Z"
      />
      <path fill="#195858" d="M0 212v-23q87 6 262-26 110-21 238-4v53Z" />
      <path fill="#0d4244" d="M0 179q94-16 214 15t286-25v43H0Z" />
      <path
        fill="#a0cd98"
        d="M181 212q53-23 108-30 67-9 106-25-23 15-87 28-77 15-94 27Z"
      />
    </svg>
  );
}
