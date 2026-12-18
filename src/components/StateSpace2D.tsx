import { useCallback, useId, useMemo, useRef, useState } from "react";
import type { PointerEvent } from "react";
import {
  potential,
  sampleAt,
  trajectory,
  field,
  viewportPotential,
  dynamicsOf,
} from "../model/lyapunov";
import type { Parameters, Sample, Vec2 } from "../model/lyapunov";
import type { MathId } from "../interaction";
import { clamp, clientToSvgPoint, pointsToPath } from "../utils/svg";
import {
  StateSpaceTeachingOverlay,
  stateSpaceDynamicsHelp,
  stateSpaceKeySelect,
  stateSpacePointKey,
} from "./StateSpaceOverlays";

type Props = {
  params: Parameters;
  time: number;
  current?: Sample;
  active: MathId | null;
  onSelect: (id: MathId) => void;
  onInitialChange: (point: Vec2) => void;
};

const CX = 300;
const CY = 210;
const CONTOUR_COLORS = [
  "#488983",
  "#488983",
  "#538f7b",
  "#698e70",
  "#858f66",
  "#9d9261",
  "#ae9460",
  "#ba9060",
  "#b48162",
  "#a77060",
  "#99605a",
  "#8e5554",
];
const REVERSED_CONTOUR_COLORS = [...CONTOUR_COLORS].reverse();
const ZERO_DISSIPATION_PATH = `M30,${CY} L570,${CY}`;
const INVARIANT_ORIGIN = { x: CX, y: CY };
const E_LABEL = { x: 38, y: CY - 13 };

export default function StateSpace2D({
  params,
  time,
  current: providedCurrent,
  active,
  onSelect,
  onInitialChange,
}: Props) {
  const uid = useId().replace(/:/g, "");
  const svgRef = useRef<SVGSVGElement>(null);
  const drag = useRef<{
    startX: number;
    startY: number;
    moved: boolean;
    scale: number;
  } | null>(null);
  const [dragging, setDragging] = useState(false);
  const current = providedCurrent ?? sampleAt(time, params);
  const initialV = viewportPotential(params);
  const dynamics = dynamicsOf(params);
  const boundaryColor = dynamics === "outward" ? "#ff8a8a" : "#65e6d0";
  const extent = Math.sqrt(Math.max(initialV, params.theta, 0.25));
  const autoScale = Math.min(
    244 / Math.max(3.2, extent * 1.15),
    163 / Math.max(2.6, (extent / Math.sqrt(params.stretch)) * 1.15),
  );
  const scale = dragging && drag.current ? drag.current.scale : autoScale;
  const project = useCallback(
    (p: Vec2) => ({ x: CX + p.x * scale, y: CY - p.y * scale }),
    [scale],
  );
  const state = project(current.point);
  const initial = project(params.initial);
  const boundaryX = Math.sqrt(params.theta) * scale;
  const boundaryY = boundaryX / Math.sqrt(params.stretch);
  const samples = useMemo(() => trajectory(params, 420), [params]);
  const historyPath = pointsToPath([
    ...samples.filter((s) => s.time < time).map((s) => project(s.point)),
    state,
  ]);
  const futurePath = pointsToPath([
    state,
    ...samples.filter((s) => s.time > time).map((s) => project(s.point)),
  ]);
  const selectKey = (id: MathId) => stateSpaceKeySelect(id, onSelect);
  const pointKey = (point: Vec2) =>
    stateSpacePointKey(point, onSelect, onInitialChange);
  const startDrag = (event: PointerEvent<SVGElement>) => {
    if (event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.focus();
    drag.current = {
      startX: event.clientX,
      startY: event.clientY,
      moved: false,
      scale,
    };
    svgRef.current?.setPointerCapture(event.pointerId);
    setDragging(true);
    onSelect("x");
  };
  const moveDrag = (event: PointerEvent<SVGSVGElement>) => {
    const session = drag.current;
    if (!session) return;
    if (
      !session.moved &&
      Math.hypot(
        event.clientX - session.startX,
        event.clientY - session.startY,
      ) < 4
    )
      return;
    session.moved = true;
    const local = clientToSvgPoint(
      svgRef.current,
      event.clientX,
      event.clientY,
    );
    if (!local) return;
    onInitialChange({
      x: clamp((local.x - CX) / session.scale, -3, 3),
      y: clamp((CY - local.y) / session.scale, -3, 3),
    });
  };
  const endDrag = (event: PointerEvent<SVGSVGElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId))
      event.currentTarget.releasePointerCapture(event.pointerId);
    drag.current = null;
    setDragging(false);
  };
  const contourMax = Math.max(initialV * 1.8, params.theta * 2.5, 22);
  const terrainActive = active === "V";
  const pointActive = active === "x" || active === "y";
  const boundaryActive = active === "theta" || active === "y";
  const arrows = useMemo(() => {
    if (dynamics === "drift") return [];
    const lines = [];
    for (let sx = 90; sx <= 510; sx += 60) {
      for (let sy = 70; sy <= 370; sy += 60) {
        const p = { x: (sx - CX) / scale, y: (CY - sy) / scale };
        const v = field(p, params);
        const norm = Math.hypot(v.x, v.y);
        if (norm < 0.001) continue;
        const length = 9 + Math.min(norm, 3) * 2;
        lines.push(
          <line
            key={`${sx}-${sy}`}
            x1={sx}
            y1={sy}
            x2={sx + (v.x / norm) * length}
            y2={sy - (v.y / norm) * length}
          />,
        );
      }
    }
    return lines;
  }, [dynamics, scale, params]);
  const dynamicsHelp = stateSpaceDynamicsHelp(params);

  return (
    <div className="state-visual">
      <svg
        ref={svgRef}
        viewBox="0 0 600 440"
        data-testid="state-space"
        role="group"
        aria-label="状態空間。点の位置とTCZ、Lyapunov関数の等高線"
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        style={{
          display: "block",
          width: "100%",
          height: "auto",
          background: "#0b1017",
        }}
      >
        <defs>
          <clipPath id={`${uid}-clip`}>
            <rect x="22" y="20" width="556" height="380" rx="3" />
          </clipPath>
          <filter
            id={`${uid}-glow`}
            x="-100%"
            y="-100%"
            width="300%"
            height="300%"
          >
            <feGaussianBlur stdDeviation="3" />
          </filter>
          <radialGradient id={`${uid}-tcz`}>
            <stop offset="0" stopColor="#65e6d0" stopOpacity=".10" />
            <stop offset="1" stopColor="#65e6d0" stopOpacity=".025" />
          </radialGradient>
          <marker
            id={`${uid}-arrow`}
            viewBox="0 0 6 6"
            refX="4.5"
            refY="3"
            markerWidth="4"
            markerHeight="4"
            orient="auto"
          >
            <path
              d="M0 0L6 3L0 6"
              fill="none"
              stroke="#779399"
              strokeWidth="1"
            />
          </marker>
          <linearGradient id={`${uid}-legend`}>
            <stop stopColor="#488983" />
            <stop offset=".5" stopColor="#ae9460" />
            <stop offset="1" stopColor="#8e5554" />
          </linearGradient>
        </defs>
        <g clipPath={`url(#${uid}-clip)`}>
          <g
            className="svg-target terrain-target"
            role="button"
            tabIndex={0}
            aria-label="Lyapunov関数 V の等高線を選択"
            onClick={() => onSelect("V")}
            onKeyDown={selectKey("V")}
            style={{ cursor: "pointer" }}
          >
            <title>等高線は同じVの値を結びます</title>
            <rect x="22" y="20" width="556" height="380" fill="#0b1017" />
            {REVERSED_CONTOUR_COLORS.map((color, i) => {
              const r = ((Math.sqrt(contourMax) * (12 - i)) / 12) * scale;
              return (
                <ellipse
                  key={i}
                  cx={CX}
                  cy={CY}
                  rx={r}
                  ry={r / Math.sqrt(params.stretch)}
                  fill={color}
                  fillOpacity={terrainActive ? 0.037 : 0.017}
                  stroke={color}
                  strokeOpacity={terrainActive ? 0.9 : 0.55}
                  strokeWidth={terrainActive ? 1.5 : 1}
                />
              );
            })}
          </g>
          <g
            stroke="#26323f"
            strokeWidth=".65"
            opacity=".65"
            pointerEvents="none"
          >
            {Array.from({ length: 13 }, (_, i) => i - 6).map((i) => (
              <g key={i}>
                <line
                  x1={CX + i * scale}
                  y1="25"
                  x2={CX + i * scale}
                  y2="395"
                />
                <line
                  x1="27"
                  y1={CY + i * scale}
                  x2="573"
                  y2={CY + i * scale}
                />
              </g>
            ))}
          </g>
          <g stroke="#49616b" strokeWidth="1" pointerEvents="none">
            <line x1="35" y1={CY} x2="565" y2={CY} />
            <line x1={CX} y1="30" x2={CX} y2="390" />
          </g>
          {dynamics !== "drift" && (
            <g
              className="field-arrows"
              stroke="#779399"
              strokeWidth=".9"
              opacity={active === "alpha" ? 0.75 : 0.28}
              markerEnd={`url(#${uid}-arrow)`}
              pointerEvents="none"
            >
              {arrows}
            </g>
          )}
          <ellipse
            className="svg-target"
            cx={CX}
            cy={CY}
            rx={boundaryX}
            ry={boundaryY}
            fill={active === "omega" ? "#65e6d02b" : `url(#${uid}-tcz)`}
            stroke="none"
            role="button"
            tabIndex={0}
            aria-label="TCZ領域 Ωθ を選択"
            onClick={() => onSelect("omega")}
            onKeyDown={selectKey("omega")}
            style={{ cursor: "pointer" }}
          >
            <title>TCZ：V(x) ≤ θ</title>
          </ellipse>
          <ellipse
            cx={CX}
            cy={CY}
            rx={boundaryX}
            ry={boundaryY}
            fill="none"
            stroke={boundaryColor}
            strokeWidth={boundaryActive ? 7 : 3}
            opacity={boundaryActive ? 0.25 : 0.08}
            filter={`url(#${uid}-glow)`}
            pointerEvents="none"
          />
          <ellipse
            className="svg-target"
            cx={CX}
            cy={CY}
            rx={boundaryX}
            ry={boundaryY}
            fill="none"
            stroke={boundaryColor}
            strokeWidth={boundaryActive ? 3 : 1.5}
            opacity={boundaryActive ? 1 : 0.8}
          />
          <ellipse
            cx={CX}
            cy={CY}
            rx={boundaryX}
            ry={boundaryY}
            fill="none"
            stroke="transparent"
            strokeWidth="16"
            role="button"
            tabIndex={0}
            aria-label="TCZの境界 θ を選択"
            onClick={() => onSelect("theta")}
            onKeyDown={selectKey("theta")}
            className="svg-target"
            style={{ cursor: "pointer" }}
          >
            <title>境界：V(x) = θ</title>
          </ellipse>
          <g
            fill="#8db8b0"
            textAnchor="middle"
            pointerEvents="none"
            style={{ fontFamily: "inherit" }}
          >
            <text x={CX} y={CY - 10} fontSize="13" letterSpacing="3">
              TCZ
            </text>
            <text x={CX} y={CY + 13} fontSize="11" fill="#688e89">
              V ≤ θ
            </text>
          </g>
          <path
            d={futurePath}
            fill="none"
            stroke="#9eb8b9"
            strokeWidth="1.2"
            strokeDasharray="3 6"
            opacity=".25"
            pointerEvents="none"
          />
          <path
            d={historyPath}
            fill="none"
            stroke="#65e6d0"
            strokeWidth="5"
            opacity=".13"
            filter={`url(#${uid}-glow)`}
            pointerEvents="none"
          />
          <path
            d={historyPath}
            fill="none"
            stroke="#b5f3e8"
            strokeWidth={pointActive ? 2 : 1.5}
            opacity=".9"
            pointerEvents="none"
          />
          <path
            className="svg-target"
            d={historyPath}
            fill="none"
            stroke="transparent"
            strokeWidth="14"
            role="button"
            tabIndex={0}
            aria-label="状態の軌跡 x(t) を選択"
            onClick={() => onSelect("x")}
            onKeyDown={selectKey("x")}
            style={{ cursor: "pointer" }}
          />
          <g
            fill="#8095a1"
            fontSize="12"
            style={{ fontFamily: "monospace" }}
            pointerEvents="none"
          >
            <text x="554" y={CY - 10}>
              x₁
            </text>
            <text x={CX + 12} y="41">
              x₂
            </text>
            <text x={CX - 15} y={CY + 17}>
              0
            </text>
          </g>
          <StateSpaceTeachingOverlay
            params={params}
            time={time}
            current={current}
            samples={samples}
            active={active}
            onSelect={onSelect}
            state={state}
            projectPoint={project}
            zeroDissipationPath={ZERO_DISSIPATION_PATH}
            invariantOrigin={INVARIANT_ORIGIN}
            eLabel={E_LABEL}
          />
          <circle
            cx={initial.x}
            cy={initial.y}
            r="5"
            fill="#101923"
            stroke="#9faeaf"
            strokeWidth="1.5"
            pointerEvents="none"
          />
          {time > 0.3 && (
            <text
              x={initial.x + 12}
              y={initial.y - 12}
              fill="#7f949c"
              fontSize="11"
              pointerEvents="none"
            >
              x(0)
            </text>
          )}
          <circle
            className="svg-target draggable-point"
            cx={initial.x}
            cy={initial.y}
            r="13"
            fill="transparent"
            role="button"
            tabIndex={0}
            aria-label="初期状態。ドラッグか矢印キーで移動"
            onPointerDown={startDrag}
            onClick={() => onSelect("x")}
            onKeyDown={pointKey(params.initial)}
            style={{
              cursor: dragging ? "grabbing" : "grab",
              touchAction: "none",
            }}
          />
          <circle
            cx={state.x}
            cy={state.y}
            r={pointActive ? 19 : 13}
            fill="#65e6d0"
            opacity={pointActive ? 0.23 : 0.13}
            filter={`url(#${uid}-glow)`}
            pointerEvents="none"
          />
          <circle
            cx={state.x}
            cy={state.y}
            r={pointActive ? 11 : 9}
            fill="none"
            stroke="#65e6d0"
            opacity=".4"
            pointerEvents="none"
          />
          <circle
            cx={state.x}
            cy={state.y}
            r="5"
            fill="#d9fff6"
            stroke="#65e6d0"
            strokeWidth="1.5"
            pointerEvents="none"
          />
          <circle
            className="svg-target draggable-point"
            data-testid="state-point"
            data-x={current.point.x}
            data-y={current.point.y}
            cx={state.x}
            cy={state.y}
            r="15"
            fill="transparent"
            role="button"
            tabIndex={0}
            aria-label={`現在状態 x(t)。座標 ${current.point.x.toFixed(2)}, ${current.point.y.toFixed(2)}。ドラッグか矢印キーで初期状態を変更`}
            onPointerDown={startDrag}
            onClick={() => onSelect("x")}
            onKeyDown={pointKey(current.point)}
            style={{
              cursor: dragging ? "grabbing" : "grab",
              touchAction: "none",
            }}
          >
            <title>ドラッグで初期状態を変更</title>
          </circle>
          <g
            transform={`translate(${state.x + (state.x > 450 ? -83 : 17)},${state.y - 33})`}
            pointerEvents="none"
          >
            <rect
              width="69"
              height="25"
              rx="5"
              fill="#101d25"
              stroke="#38534f"
              strokeWidth=".7"
            />
            <text
              x="11"
              y="17"
              fill="#c3f9eb"
              fontSize="12"
              style={{ fontFamily: "monospace" }}
            >
              x(t)
            </text>
            <circle cx="55" cy="12" r="2" fill="#65e6d0" />
          </g>
        </g>
        <g
          transform="translate(32,420)"
          fill="#82939f"
          fontSize="10"
          style={{ fontFamily: "monospace" }}
          pointerEvents="none"
        >
          <text>LOW V</text>
          <rect
            x="44"
            y="-6"
            width="78"
            height="3"
            rx="1.5"
            fill={`url(#${uid}-legend)`}
          />
          <text x="132">HIGH V</text>
          <text x="534" textAnchor="end">
            V(x(t)) = {potential(current.point, params).toFixed(3)}
          </text>
        </g>
      </svg>
      {dynamicsHelp && <p className="state-help">{dynamicsHelp}</p>}
      <p className="state-help">
        点をドラッグして初期状態を変更 · 図をクリックすると数式と連動
        <br />
        <span>キーボード：点にフォーカスして矢印キーで移動</span>
      </p>
    </div>
  );
}
