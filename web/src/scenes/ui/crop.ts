/**
 * Left edge (px) of a canvas `canvasW` wide inside a box `boxW` wide.
 * A canvas narrower than the box is centred. A wider one (a phone shows a window of the scene) is centred on `focus`
 * (the city's focus column as a fraction of the canvas width) but clamped so no blank edge ever shows, whatever the focus.
 */
export function cropLeft(boxW: number, canvasW: number, focus: number): number {
  if (canvasW <= boxW) return (boxW - canvasW) / 2;
  const want = boxW / 2 - Math.min(1, Math.max(0, focus)) * canvasW;
  return Math.min(0, Math.max(boxW - canvasW, want));
}
