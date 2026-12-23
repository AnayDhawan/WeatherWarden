// Ray casting on GeoJSON coordinates ([lon, lat]). A point inside a hole is outside; a point exactly on an edge may fall either side.
type Ring = number[][];

function inRing(lon: number, lat: number, ring: Ring): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** `polygons` is a MultiPolygon's coordinates: polygons of rings, the first ring the outline and the rest holes. */
export function inMultiPolygon(lon: number, lat: number, polygons: Ring[][]): boolean {
  return polygons.some(([outline, ...holes]) => inRing(lon, lat, outline) && !holes.some((h) => inRing(lon, lat, h)));
}
