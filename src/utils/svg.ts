import type { KeyboardEvent } from "react";

export type Point2D = { x: number; y: number };

/** Clamp a numeric value to the inclusive range [min, max]. */
export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/** Build an SVG polyline/polygon path string with two-decimal coordinates. */
export function pointsToPath(
  points: readonly Point2D[],
  close = false,
): string {
  return (
    points
      .map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(2)},${p.y.toFixed(2)}`)
      .join(" ") + (close ? " Z" : "")
  );
}

/** Convert pointer client coordinates into an SVG element's local coordinate system. */
export function clientToSvgPoint(
  svg: SVGSVGElement | null,
  clientX: number,
  clientY: number,
): Point2D | null {
  const matrix = svg?.getScreenCTM();
  if (!svg || !matrix) return null;
  const point = svg.createSVGPoint();
  point.x = clientX;
  point.y = clientY;
  const local = point.matrixTransform(matrix.inverse());
  return { x: local.x, y: local.y };
}

/** Map arrow keys to a 2D state-space displacement (y increases upward). */
export function arrowKeyDelta(key: string, step: number): Point2D | null {
  switch (key) {
    case "ArrowLeft":
      return { x: -step, y: 0 };
    case "ArrowRight":
      return { x: step, y: 0 };
    case "ArrowUp":
      return { x: 0, y: step };
    case "ArrowDown":
      return { x: 0, y: -step };
    default:
      return null;
  }
}

/** Handle Enter / Space activation on interactive SVG role="button" elements. */
export function handleActivationKey(
  event: KeyboardEvent<SVGElement>,
  onActivate: () => void,
): boolean {
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    onActivate();
    return true;
  }
  return false;
}
