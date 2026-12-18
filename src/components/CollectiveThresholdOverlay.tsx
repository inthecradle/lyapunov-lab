import type { terrainThreshold } from "../model/terrainThreshold";
import type { terrainThresholdMesh } from "../model/terrainThresholdMesh";

type Threshold = ReturnType<typeof terrainThreshold>;
type ThresholdMesh = NonNullable<ReturnType<typeof terrainThresholdMesh>>;

type Props = {
  areaTestId: string;
  boundaryTestId: string;
  threshold: Threshold;
  mesh: ThresholdMesh;
  includeBounds?: boolean;
};

/** Shared SVG overlay for the terrain sublevel threshold area and boundary. */
export default function CollectiveThresholdOverlay({
  areaTestId,
  boundaryTestId,
  threshold,
  mesh,
  includeBounds = false,
}: Props) {
  return (
    <g data-testid={areaTestId} data-kind={threshold.kind} pointerEvents="none">
      <g fill="#65e6a4" fillOpacity=".22">
        {mesh.patches.map((patch) => (
          <path key={patch.key} d={patch.d} />
        ))}
      </g>
      <g
        data-testid={boundaryTestId}
        data-center-x={threshold.center?.x}
        data-center-y={threshold.center?.y}
        data-radius={threshold.radius ?? undefined}
        data-min-x={includeBounds ? mesh.minX : undefined}
        data-max-x={includeBounds ? mesh.maxX : undefined}
        data-min-y={includeBounds ? mesh.minY : undefined}
        data-max-y={includeBounds ? mesh.maxY : undefined}
        fill="none"
        stroke="#83ffb8"
        strokeWidth="1.6"
      >
        {mesh.point ? (
          <circle cx={mesh.point.x} cy={mesh.point.y} r="3" />
        ) : (
          <path d={mesh.boundary} />
        )}
      </g>
    </g>
  );
}
