import { useMemo, type KeyboardEvent } from "react";
import {
  dynamicsOf,
  field,
  potentialDerivative,
  velocityAt,
  type Parameters,
  type Sample,
  type Vec2,
} from "../model/lyapunov";
import type { MathId } from "../interaction";
import {
  arrowKeyDelta,
  clamp,
  handleActivationKey,
  pointsToPath,
  type Point2D,
} from "../utils/svg";

export function stateSpaceKeySelect(
  id: MathId,
  onSelect: (id: MathId) => void,
) {
  return (event: KeyboardEvent<SVGElement>) => {
    handleActivationKey(event, () => onSelect(id));
  };
}

export function stateSpacePointKey(
  point: Vec2,
  onSelect: (id: MathId) => void,
  onInitialChange: (point: Vec2) => void,
) {
  return (event: KeyboardEvent<SVGElement>) => {
    handleActivationKey(event, () => onSelect("x"));
    const delta = arrowKeyDelta(event.key, event.shiftKey ? 0.25 : 0.1);
    if (delta) {
      event.preventDefault();
      onSelect("x");
      onInitialChange({
        x: clamp(point.x + delta.x, -3, 3),
        y: clamp(point.y + delta.y, -3, 3),
      });
    }
  };
}

export function stateSpaceDynamicsHelp(params: Parameters): string | null {
  if (!params.dynamics) return null;
  const dynamics = dynamicsOf(params);
  if (dynamics === "drift") {
    return "矢印：現在の進行方向。TCZ内の漂遊は追加した可視化モデルです。";
  }
  if (dynamics === "lasalle") {
    return params.rotation !== 0
      ? "黄破線：散逸ゼロ集合 E（V̇ = 0）／ 青点：最大不変集合 M"
      : "黄破線：散逸ゼロ集合 E。この設定では線全体が不変で、M = E です。";
  }
  return "境界上の矢印：状態の進む向き（赤は外向き、緑は接線または内向き）";
}

type TeachingOverlayProps = {
  params: Parameters;
  time: number;
  current: Sample;
  samples: readonly Sample[];
  active: MathId | null;
  onSelect: (id: MathId) => void;
  state: Point2D;
  projectPoint: (point: Vec2, z: number) => Point2D;
  zeroDissipationPath: string;
  invariantOrigin: Point2D;
  eLabel: Point2D;
};

export function StateSpaceTeachingOverlay({
  params,
  time,
  current,
  samples,
  active,
  onSelect,
  state,
  projectPoint,
  zeroDissipationPath,
  invariantOrigin,
  eLabel,
}: TeachingOverlayProps) {
  const dynamics = dynamicsOf(params);
  const boundaryDirection =
    dynamics === "outward"
      ? "outward"
      : dynamics === "inward"
        ? "inward"
        : "tangent";
  const keySelect = (id: MathId) => stateSpaceKeySelect(id, onSelect);

  const boundaryVectors = useMemo(() => {
    if (!params.dynamics || dynamics === "lasalle" || dynamics === "drift")
      return null;
    return Array.from({ length: 12 }, (_, i) => {
      const angle = (2 * Math.PI * i) / 12;
      const point = {
        x: Math.sqrt(params.theta) * Math.cos(angle),
        y: Math.sqrt(params.theta / params.stretch) * Math.sin(angle),
      };
      const velocity = field(point, params);
      const derivative = potentialDerivative(point, params);
      const start = projectPoint(point, params.theta);
      const next = projectPoint(
        {
          x: point.x + velocity.x * 0.01,
          y: point.y + velocity.y * 0.01,
        },
        params.theta + derivative * 0.01,
      );
      const dx = next.x - start.x,
        dy = next.y - start.y;
      const length = Math.hypot(dx, dy);
      if (length < 1e-8) return null;
      const ux = dx / length,
        uy = dy / length;
      const end = { x: start.x + 19 * ux, y: start.y + 19 * uy };
      const color = derivative > 1e-7 ? "#ff8a8a" : "#65e6d0";
      return (
        <g key={i} stroke={color} fill={color}>
          <line
            x1={start.x}
            y1={start.y}
            x2={end.x}
            y2={end.y}
            strokeWidth="1.8"
          />
          <path
            d={`M${end.x},${end.y} L${end.x - 5 * ux + 2.5 * uy},${end.y - 5 * uy - 2.5 * ux} L${end.x - 5 * ux - 2.5 * uy},${end.y - 5 * uy + 2.5 * ux}Z`}
            stroke="none"
          />
        </g>
      );
    });
  }, [params, dynamics, projectPoint]);

  const driftOverlay =
    dynamics === "drift"
      ? (() => {
          const velocity = velocityAt(time, params);
          const next = projectPoint(
            {
              x: current.point.x + velocity.x * 0.01,
              y: current.point.y + velocity.y * 0.01,
            },
            current.value + current.derivative * 0.01,
          );
          const dx = next.x - state.x,
            dy = next.y - state.y;
          const length = Math.hypot(dx, dy);
          const ux = length > 1e-9 ? dx / length : 0;
          const uy = length > 1e-9 ? dy / length : 0;
          const end = { x: state.x + 38 * ux, y: state.y + 38 * uy };
          const insidePath = pointsToPath([
            ...samples
              .filter(
                (sample) => sample.time < time && sample.value <= params.theta,
              )
              .map((sample) => projectPoint(sample.point, sample.value)),
            ...(current.value <= params.theta ? [state] : []),
          ]);
          return (
            <g pointerEvents="none">
              <path
                data-testid="interior-trajectory"
                d={insidePath}
                fill="none"
                stroke="#a7b9ff"
                strokeWidth="2.6"
              />
              <g
                data-testid="velocity-vector"
                role="img"
                aria-label="現在の速度方向"
                data-vx={velocity.x}
                data-vy={velocity.y}
                stroke="#b5c6ff"
                fill="#b5c6ff"
              >
                {length > 1e-9 ? (
                  <>
                    <line
                      x1={state.x + 12 * ux}
                      y1={state.y + 12 * uy}
                      x2={end.x}
                      y2={end.y}
                      strokeWidth="2"
                    />
                    <path
                      d={`M${end.x},${end.y} L${end.x - 7 * ux + 3.5 * uy},${end.y - 7 * uy - 3.5 * ux} L${end.x - 7 * ux - 3.5 * uy},${end.y - 7 * uy + 3.5 * ux}Z`}
                      stroke="none"
                    />
                  </>
                ) : (
                  <text
                    x={state.x + 18}
                    y={state.y + 20}
                    fontSize="11"
                    stroke="none"
                  >
                    速度 0
                  </text>
                )}
              </g>
            </g>
          );
        })()
      : null;

  return (
    <>
      {driftOverlay}
      {boundaryVectors && (
        <g
          data-testid="boundary-vectors"
          data-direction={boundaryDirection}
          pointerEvents="none"
        >
          {boundaryVectors}
        </g>
      )}
      {dynamics === "lasalle" && (
        <>
          <g
            data-testid="zero-dissipation-set"
            role="button"
            tabIndex={0}
            aria-label="散逸ゼロ集合 E を選択"
            className="svg-target"
            onClick={() => onSelect("derivative")}
            onKeyDown={keySelect("derivative")}
            style={{ cursor: "pointer" }}
          >
            <path
              d={zeroDissipationPath}
              fill="none"
              stroke="#e9bc6a"
              strokeWidth={active === "derivative" ? 3 : 2}
              strokeDasharray="7 5"
            />
            <path
              d={zeroDissipationPath}
              fill="none"
              stroke="transparent"
              strokeWidth="12"
            />
            <text x={eLabel.x} y={eLabel.y - 8} fill="#e9bc6a" fontSize="11">
              {params.rotation === 0 ? "M = E = {x₂ = 0}" : "E = {x₂ = 0}"}
            </text>
          </g>
          {params.rotation !== 0 && (
            <g
              data-testid="invariant-set"
              role="button"
              tabIndex={0}
              aria-label="最大不変集合 M 原点を選択"
              className="svg-target"
              onClick={() => onSelect("x")}
              onKeyDown={keySelect("x")}
              style={{ cursor: "pointer" }}
            >
              <circle
                cx={invariantOrigin.x}
                cy={invariantOrigin.y}
                r="11"
                fill="#8da7ff"
                fillOpacity=".16"
              />
              <circle
                cx={invariantOrigin.x}
                cy={invariantOrigin.y}
                r="4.5"
                fill="#8da7ff"
                stroke="#cfdaff"
                strokeWidth="1"
              />
              <text
                x={invariantOrigin.x + 13}
                y={invariantOrigin.y + 20}
                fill="#b6c7ff"
                fontSize="11"
              >
                M = {"{0}"}
              </text>
            </g>
          )}
        </>
      )}
    </>
  );
}
