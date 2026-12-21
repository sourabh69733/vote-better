// Pure helpers the mockups' client components can import. data.ts reads files, so it stays on the server.

export const monthLabel = (value: string | null) => {
  if (!value) return "not announced";
  const [year, month] = value.split("-");
  return `${["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"][Number(month) - 1]} ${year}`;
};

// "2026-11-06" as "6 November 2026".
export const dayLabel = (value: string) => `${Number(value.slice(8, 10))} ${monthLabel(value.slice(0, 7))}`;

export const num = (value: number) => value.toLocaleString("en-IN");

// Black or white text, whichever has the higher contrast on a party colour (they tie at a luminance of 0.179).
export function onColor(hex: string) {
  const [r, g, b] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.179 ? "#111111" : "#ffffff";
}

export function ordinal(n: number) {
  const tail = n % 100;
  if (tail >= 11 && tail <= 13) return `${n}th`;
  return `${n}${["th", "st", "nd", "rd"][n % 10] ?? "th"}`;
}
