export function vnd(value: number | string | null | undefined): string {
  const n = Number(value || 0);
  return `${n.toLocaleString("vi-VN")}đ`;
}

export function dateVN(value: Date | string | null | undefined): string {
  if (!value) return "—";
  const d = value instanceof Date ? value : new Date(value);
  return d.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });
}

export function dateTimeVN(value: Date | string | null | undefined): string {
  if (!value) return "—";
  const d = value instanceof Date ? value : new Date(value);
  return d.toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(-2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
}

export function discountPercent(list: number, sale: number): number {
  if (!list || !sale || sale >= list) return 0;
  return Math.round(((list - sale) / list) * 100);
}
