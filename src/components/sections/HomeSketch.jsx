/** Decorative, pointer-free accents drawn for the Power Hub homepage. */
export function HomeSketchLine({ className = '' }) {
  return (
    <svg aria-hidden="true" focusable="false" className={`home-sketch-line ${className}`} viewBox="0 0 160 14" fill="none" preserveAspectRatio="none">
      <path d="M4 8.5C28 4.1 68 3.5 106 4.5c18 .6 34 0 50-1.5" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      <path d="M13 12c38-3.2 81-4.7 123-4.1" stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity=".55" />
    </svg>
  );
}

export function HomeSketchCircle() {
  return (
    <svg aria-hidden="true" focusable="false" className="home-sketch-circle" viewBox="0 0 160 52" preserveAspectRatio="none" fill="none">
      <path d="M118 8C93 1 41 3 16 13 1 19 0 33 17 41c22 11 71 11 106 3 24-6 36-17 33-27-2-7-14-11-28-12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      <path d="M16 43c14 7 43 9 66 7" stroke="currentColor" strokeWidth="1" strokeLinecap="round" opacity=".56" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export function HomeSketchArrow() {
  return (
    <svg aria-hidden="true" focusable="false" className="home-sketch-arrow" viewBox="0 0 28 25" fill="none">
      <path d="M3 21C10.3 19.7 17.8 13.7 22.1 5.4M13.5 7.7c3.6-1.2 6.2-1.8 9.6-3.3-.2 3.5-.5 6.4-1.4 9.6" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Larger margin-style pointer, placed beside the Gallery button rather than over content. */
export function HomeSketchPointer() {
  return (
    <svg aria-hidden="true" focusable="false" className="home-sketch-pointer" viewBox="0 0 94 54" fill="none">
      <path d="M88 8C73 3 61 19 49 28c-12 8-22 11-41 9m13-11L6 37l15 9" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M83 12c-13 0-22 15-33 21-11 7-23 9-33 9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" opacity=".55" />
    </svg>
  );
}
