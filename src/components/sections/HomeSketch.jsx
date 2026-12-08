/** Decorative, pointer-free accents drawn for the Power Hub homepage. */
export function HomeSketchLine({ className = '' }) {
  return (
    <svg aria-hidden="true" focusable="false" className={`home-sketch-line ${className}`} viewBox="0 0 160 14" fill="none" preserveAspectRatio="none">
      <path d="M4 8.5C28 4.1 68 3.5 106 4.5c18 .6 34 0 50-1.5" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
      <path d="M13 12c38-3.2 81-4.7 123-4.1" stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity=".55" />
    </svg>
  );
}

export function HomeSketchArrow() {
  return (
    <svg aria-hidden="true" focusable="false" className="home-sketch-arrow" viewBox="0 0 28 25" fill="none">
      <path d="M3 21C10.3 19.7 17.8 13.7 22.1 5.4M13.5 7.7c3.6-1.2 6.2-1.8 9.6-3.3-.2 3.5-.5 6.4-1.4 9.6" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
