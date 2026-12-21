export default function Stars({ value = 0, onChange, size = '1rem' }) {
  return (
    <span className="stars" style={{ fontSize: size }} aria-label={`${value} sur 5`}>
      {[1, 2, 3, 4, 5].map((n) =>
        onChange ? (
          <button type="button" key={n} className={n <= value ? 'on' : ''} onClick={() => onChange(n)} aria-label={`${n} étoile${n > 1 ? 's' : ''}`}>★</button>
        ) : (
          <span key={n} className={n <= Math.round(value) ? 'on' : ''}>★</span>
        )
      )}
    </span>
  );
}
