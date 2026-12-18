import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import {
  DURATION,
  guarantees,
  dynamicsOf,
  driftTiming,
  sampleAt,
  trajectory,
  type Parameters,
  type Sample,
} from "../model/lyapunov";
import type { MathId } from "../interaction";
import {
  clamp,
  clientToSvgPoint,
  handleActivationKey,
  pointsToPath,
} from "../utils/svg";

type Props = {
  params: Parameters;
  time: number;
  current?: Sample;
  validity?: ReturnType<typeof guarantees>;
  active: MathId | null;
  onSelect: (id: MathId) => void;
  onTimeChange: (time: number) => void;
};

const LEFT = 48;
const RIGHT = 454;
const TOP = 22;
const BOTTOM = 212;
const px = (t: number) => LEFT + (t / DURATION) * (RIGHT - LEFT);

export default function TimeGraph({
  params,
  time,
  current: providedCurrent,
  validity: providedValidity,
  active,
  onSelect,
  onTimeChange,
}: Props) {
  const uid = useId().replace(/:/g, "");
  const [view, setView] = useState<"y" | "V">("y");
  const dynamics = dynamicsOf(params);
  const validity = useMemo(
    () => providedValidity ?? guarantees(params),
    [providedValidity, params],
  );
  const validComparison = validity.comparison;
  const isLasalle = dynamics === "lasalle";
  const entryTime = useMemo(
    () => (dynamics === "drift" ? driftTiming(params).entryTime : null),
    [dynamics, params],
  );
  useEffect(() => {
    setView(dynamics === "lasalle" ? "V" : "y");
  }, [dynamics]);
  const svgRef = useRef<SVGSVGElement>(null);
  const points = useMemo(() => trajectory(params, 240), [params]);
  const current = providedCurrent ?? sampleAt(time, params);
  const initial = points[0];
  const outside = initial.residual > 1e-10;
  const showComparison = outside && !isLasalle;
  const { low, high, actualPath, boundPath } = useMemo(() => {
    const lowValue =
      view === "y"
        ? Math.min(-0.12, ...points.map((p) => p.residual * 1.18))
        : 0;
    const highValue = Math.max(
      ...points.map((p) => (view === "V" ? p.value * 1.12 : p.residual * 1.14)),
      view === "V" ? params.theta * 1.3 : 1,
    );
    const toY = (v: number) =>
      BOTTOM - ((v - lowValue) / (highValue - lowValue)) * (BOTTOM - TOP);
    const actual = pointsToPath(
      points.map((p) => ({
        x: px(p.time),
        y: toY(view === "V" ? p.value : p.residual),
      })),
    );
    const bound = pointsToPath(
      points.map((p) => ({
        x: px(p.time),
        y: toY(p.bound + (view === "V" ? params.theta : 0)),
      })),
    );
    return {
      low: lowValue,
      high: highValue,
      actualPath: actual,
      boundPath: bound,
    };
  }, [points, view, params.theta]);
  const py = (value: number) =>
    BOTTOM - ((value - low) / (high - low)) * (BOTTOM - TOP);
  const value = view === "y" ? current.residual : current.value;
  const selectCurve = (id: MathId) => ({
    role: "button" as const,
    tabIndex: 0,
    onPointerDown: (event: PointerEvent<SVGPathElement>) =>
      event.stopPropagation(),
    onClick: () => onSelect(id),
    onKeyDown: (event: KeyboardEvent<SVGPathElement>) => {
      handleActivationKey(event, () => onSelect(id));
    },
    style: { cursor: "pointer" },
  });
  const seek = (event: PointerEvent<SVGSVGElement>) => {
    const point = clientToSvgPoint(
      svgRef.current,
      event.clientX,
      event.clientY,
    );
    if (!point) return;
    onTimeChange(
      clamp(((point.x - LEFT) / (RIGHT - LEFT)) * DURATION, 0, DURATION),
    );
  };
  const tangent = `M ${px(time - 0.6)},${py(value - 0.6 * current.derivative)} L ${px(time + 0.6)},${py(value + 0.6 * current.derivative)}`;
  const clipId = `${uid}-clip`;
  const playedId = `${uid}-played`;
  const fillId = `${uid}-fill`;

  return (
    <>
      <div className="graph-readout">
        <button
          className={`readout ${active === "y" || active === "V" ? "lit-text" : ""}`}
          onClick={() => onSelect(view)}
          aria-label="グラフの現在値を選択"
        >
          <span>{view === "y" ? "y(t)" : "V(x(t))"}</span>
          <strong data-testid="graph-value">{value.toFixed(3)}</strong>
        </button>
        <div className="segmented small" aria-label="グラフの表示量">
          <button aria-pressed={view === "y"} onClick={() => setView("y")}>
            残り量 y
          </button>
          <button aria-pressed={view === "V"} onClick={() => setView("V")}>
            高さ V
          </button>
        </div>
      </div>
      <svg
        ref={svgRef}
        className="time-graph"
        viewBox="0 0 480 246"
        aria-label="時間グラフ。下の時間スライダーでも操作できます。"
        data-testid="time-graph"
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          onSelect(view);
          e.currentTarget.setPointerCapture(e.pointerId);
          seek(e);
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) seek(e);
        }}
        onPointerUp={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId))
            e.currentTarget.releasePointerCapture(e.pointerId);
        }}
      >
        <defs>
          <clipPath id={clipId}>
            <rect x={LEFT} y={TOP} width={RIGHT - LEFT} height={BOTTOM - TOP} />
          </clipPath>
          <clipPath id={playedId}>
            <rect
              x={LEFT}
              y={TOP}
              width={px(time) - LEFT}
              height={BOTTOM - TOP}
            />
          </clipPath>
          <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
            <stop stopColor="#65e6d0" stopOpacity=".14" />
            <stop offset="1" stopColor="#65e6d0" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0, 1, 2, 3, 4].map((i) => {
          const v = low + ((high - low) * i) / 4;
          return (
            <g key={i}>
              <line
                x1={LEFT}
                x2={RIGHT}
                y1={py(v)}
                y2={py(v)}
                className="grid-line"
              />
              <text x={LEFT - 10} y={py(v) + 4} textAnchor="end">
                {v.toFixed(1)}
              </text>
            </g>
          );
        })}
        {[0, 2, 4, 6, 8, 10, 12].map((t) => (
          <g key={t}>
            <line
              x1={px(t)}
              x2={px(t)}
              y1={TOP}
              y2={BOTTOM}
              className="grid-line"
            />
            <text x={px(t)} y={BOTTOM + 22} textAnchor="middle">
              {t}
            </text>
          </g>
        ))}
        <text x={RIGHT + 8} y={BOTTOM + 22}>
          t
        </text>
        <g clipPath={`url(#${clipId})`}>
          {entryTime !== null && entryTime > 0 && entryTime <= DURATION && (
            <g
              data-testid="entry-marker"
              data-time={entryTime}
              pointerEvents="none"
            >
              <line
                x1={px(entryTime)}
                x2={px(entryTime)}
                y1={TOP}
                y2={BOTTOM}
                stroke="#91caff"
                strokeDasharray="3 4"
                opacity=".6"
              />
              <text
                x={Math.min(RIGHT - 66, px(entryTime) + 5)}
                y={TOP + 12}
                fill="#91caff"
              >
                TCZ到達
              </text>
            </g>
          )}
          <line
            x1={LEFT}
            x2={RIGHT}
            y1={py(view === "V" ? params.theta : 0)}
            y2={py(view === "V" ? params.theta : 0)}
            stroke="#617683"
            strokeDasharray="3 5"
          />
          <path
            d={`${actualPath} L${RIGHT},${py(view === "V" ? params.theta : 0)} L${LEFT},${py(view === "V" ? params.theta : 0)} Z`}
            fill={`url(#${fillId})`}
          />
          {showComparison && (
            <path
              d={boundPath}
              fill="none"
              stroke={validComparison ? "#8da7ff" : "#8794a2"}
              strokeWidth={
                active === "comparison" || active === "alpha" ? 3.5 : 1.8
              }
              strokeDasharray="7 6"
            />
          )}
          <path
            d={actualPath}
            fill="none"
            stroke="#65e6d0"
            opacity=".4"
            strokeWidth="2"
          />
          <path
            d={actualPath}
            fill="none"
            stroke="#65e6d0"
            strokeWidth={active === view ? 3.5 : 2.5}
            clipPath={`url(#${playedId})`}
          />
          <line
            x1={px(time)}
            x2={px(time)}
            y1={TOP}
            y2={BOTTOM}
            stroke="#dce6f5"
            opacity=".3"
          />
          <path
            d={tangent}
            fill="none"
            stroke="#ffcc66"
            strokeWidth={active === "derivative" ? 4 : 2}
          />
          <circle
            cx={px(time)}
            cy={py(value)}
            r="5"
            fill="#e8eef5"
            stroke="#65e6d0"
            strokeWidth="2"
            data-testid="graph-cursor"
            data-time={time}
          />
          <path
            d={actualPath}
            fill="none"
            stroke="transparent"
            strokeWidth="12"
            aria-label="実際の曲線を選択"
            {...selectCurve(view)}
          />
          {showComparison && (
            <path
              d={boundPath}
              fill="none"
              stroke="transparent"
              strokeWidth="12"
              aria-label={
                validComparison
                  ? "比較上限の曲線を選択"
                  : "参考曲線（保証なし）を選択"
              }
              {...selectCurve("comparison")}
            />
          )}
          <path
            d={tangent}
            fill="none"
            stroke="transparent"
            strokeWidth="12"
            aria-label="接線を選択"
            {...selectCurve("derivative")}
          />
        </g>
      </svg>
      <div className="graph-legend">
        <button
          className={active === view ? "lit-text" : ""}
          onClick={() => onSelect(view)}
        >
          <i className="line-key actual" />
          実際の{view === "y" ? "y(t)" : "V(t)"}
        </button>
        <button
          disabled={!showComparison}
          className={active === "comparison" ? "lit-text" : ""}
          onClick={() => onSelect("comparison")}
        >
          <i
            className={`line-key bound ${validComparison ? "" : "unverified"}`}
          />
          {isLasalle
            ? "指数上限は使用しません"
            : validComparison
              ? "保証される上限"
              : "参考曲線（保証なし）"}
        </button>
        <button
          className={active === "derivative" ? "lit-text" : ""}
          onClick={() => onSelect("derivative")}
        >
          <i className="line-key tangent" />
          接線
        </button>
      </div>
      {!outside && (
        <p className="inline-note">
          {validity.forwardInvariant
            ? "初期状態はTCZ内です。この場ではTCZ内を保ちます。"
            : "初期状態はTCZ内ですが、この場では外へ出る場合があります。"}
        </p>
      )}
      {dynamics === "drift" && (
        <p className="inline-note">
          到達後は y ≤ 0（V ≤
          θ）の範囲で増減します。内部の漂遊は、この教材で加えた可視化です。
        </p>
      )}
      <div className="slope-readout">
        <span>
          現在の傾き <b>{view === "V" ? "V̇(t)" : "ẏ(t)"}</b>
        </span>
        <strong data-testid="derivative">
          {current.derivative.toFixed(3)}
        </strong>
        <span>
          {current.derivative < -1e-9
            ? "評価量が減少しています"
            : current.derivative > 1e-9
              ? "評価量が増加しています"
              : "表示精度では、傾きはほぼ0です"}
        </span>
      </div>
    </>
  );
}
