export function Stars({ value, size = 12 }: { value: number; size?: number }) {
  const rounded = Math.round(Number(value || 0));
  return (
    <span className="stars" style={{ fontSize: size }} aria-label={`${Number(value || 0).toFixed(1)} trên 5 sao`}>
      {Array.from({ length: 5 }, (_, i) => (i < rounded ? "★" : "☆")).join("")}
    </span>
  );
}
