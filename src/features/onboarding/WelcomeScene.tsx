const pieces = [
  { id: "plane", className: "scene-plane", node: <Plane /> },
  { id: "globe", className: "scene-globe", node: <Globe /> },
  { id: "eight", className: "scene-eight", node: <span className="scene-num">8</span> },
  { id: "three", className: "scene-three", node: <span className="scene-num">3</span> },
  { id: "twelve", className: "scene-twelve", node: <span className="scene-num">12</span> },
  { id: "times", className: "scene-times", node: <span className="scene-num">×</span> },
  { id: "plus", className: "scene-plus", node: <span className="scene-num">+</span> },
  { id: "equals", className: "scene-equals", node: <span className="scene-num">=</span> },
  { id: "sum", className: "scene-sum", node: <span className="scene-chip">2 + 5</span> },
] as const;

export function WelcomeScene() {
  return (
    <div className="welcome-scene" aria-hidden="true">
      {pieces.map((piece) => (
        <span key={piece.id} className={`scene-slot ${piece.className}`}>
          <span className="scene-float">{piece.node}</span>
        </span>
      ))}
    </div>
  );
}

function Plane() {
  return (
    <svg className="scene-art" viewBox="0 0 200 110" width="210" height="116">
      <path d="M8 78c22-14 36-14 52 2" fill="none" stroke="#9382F5" strokeWidth="5" strokeLinecap="round" strokeDasharray="2 10" />
      <path d="M8 90c18-8 30-6 42 6" fill="none" stroke="#FFCA55" strokeWidth="5" strokeLinecap="round" strokeDasharray="2 10" />
      <path d="M62 48 34 24l16 28z" fill="#FFCA55" />
      <path d="M60 58 30 78l28-8z" fill="#FF8298" />
      <path d="M52 58c34-14 78-16 122-2 10 3 16 10 8 16-12 10-42 12-130 4-12-1-14-12 0-18z" fill="#20C9A7" />
      <path d="M96 62 132 96l-8-36z" fill="#FFCA55" />
      <circle cx="142" cy="56" r="6" fill="#fffdf8" />
      <circle cx="122" cy="58" r="5" fill="#fffdf8" />
      <circle cx="104" cy="60" r="4" fill="#fffdf8" />
    </svg>
  );
}

function Globe() {
  return (
    <svg className="scene-art" viewBox="0 0 140 140" width="168" height="168">
      <circle cx="70" cy="70" r="60" fill="#7EE0CC" />
      <ellipse cx="46" cy="58" rx="18" ry="14" fill="#FFCA55" />
      <ellipse cx="92" cy="80" rx="20" ry="12" fill="#FF8298" />
      <ellipse cx="78" cy="46" rx="12" ry="9" fill="#9382F5" />
      <ellipse cx="70" cy="70" rx="26" ry="60" fill="none" stroke="#0E7D68" strokeWidth="3" />
      <path d="M14 70h112M30 42h80M30 98h80" fill="none" stroke="#0E7D68" strokeWidth="3" strokeLinecap="round" />
      <circle cx="70" cy="70" r="60" fill="none" stroke="#0E7D68" strokeWidth="5" />
    </svg>
  );
}
