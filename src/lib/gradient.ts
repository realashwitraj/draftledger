// The colour of "linear-gradient(rgb(1, 2, 3), rgb(4, 5, 6) 58%, rgb(7, 8, 9))" at a height from 0 to 1.
export function gradientAt(image: string, height: number) {
  const stops = [...image.matchAll(/rgba?\(([\d.]+), ([\d.]+), ([\d.]+)[^)]*\)(?: ([\d.]+)%)?/g)].map((m, i, all) => ({
    at: m[4] ? Number(m[4]) / 100 : i / (all.length - 1),
    rgb: [Number(m[1]), Number(m[2]), Number(m[3])],
  }));
  if (stops.length < 2) return "";
  const t = Math.min(1, Math.max(0, height));
  const i = Math.max(1, stops.findIndex((s) => s.at >= t));
  const [a, b] = [stops[i - 1], stops[i]];
  const mix = a.rgb.map((v, k) => Math.round((v + (b.rgb[k] - v) * ((t - a.at) / (b.at - a.at || 1))) / 3) * 3); // steps of 3, so it rarely changes
  return `rgb(${mix.join(", ")})`;
}
