import { useMemo, useState } from "react";
import {
  COLLECTIVE_DURATION,
  DEFAULT_COLLECTIVE,
  collectiveGuarantees,
  sampleCollective,
  sampleCollectiveSeries,
  type CollectiveParameters,
  type Point,
} from "../model/collective";
import CollectiveTerrain3D from "./CollectiveTerrain3D";
import CollectivePlaybackDialog from "./CollectivePlaybackDialog";
import { useCollectivePlayback } from "../hooks/useCollectivePlayback";
import CollectiveTransport from "./CollectiveTransport";
import CollectiveTimeGraph from "./CollectiveTimeGraph";
import CollectiveStateSpace2D from "./CollectiveStateSpace2D";
import CollectiveOriginalCard from "./CollectiveOriginalCard";
import CollectiveConditionsPanel from "./CollectiveConditionsPanel";
import CollectiveGuaranteesPanel from "./CollectiveGuaranteesPanel";
import CollectiveFormulaBar from "./CollectiveFormulaBar";
import CollectivePersonalPanel from "./CollectivePersonalPanel";
import CollectiveAboutPanel from "./CollectiveAboutPanel";
import {
  COLLECTIVE_COLORS as COLORS,
  type CollectiveFocus,
} from "./collectivePresentation";
import { clamp } from "../utils/svg";
import "./collective-lab.css";

const PRESETS = ["個別に安定", "共有へ収束", "集団を分断"];
const SAMPLE_TIMES = Array.from(
  { length: 121 },
  (_, i) => (i / 120) * COLLECTIVE_DURATION,
);

export default function CollectiveLab({ theorem }: { theorem: 2 | 3 }) {
  const [parameters, setParameters] = useState<CollectiveParameters>(() => ({
    ...DEFAULT_COLLECTIVE,
    theorem,
    initial: DEFAULT_COLLECTIVE.initial.map((p) => ({ ...p })),
    worlds: DEFAULT_COLLECTIVE.worlds.map((p) => ({ ...p })),
    personalInitial: [...DEFAULT_COLLECTIVE.personalInitial],
    gamma: [...DEFAULT_COLLECTIVE.gamma],
  }));
  const [abstractionThreshold, setAbstractionThreshold] = useState(0.03);
  const [spatialView, setSpatialView] = useState<"2d" | "3d">("3d");
  const {
    time,
    playing,
    playbackOpen,
    introProgress,
    compactLayout,
    playbackRate,
    togglePlayback,
    seek,
    reset,
    closePlayback,
    skipIntro,
    restoreIntro,
    scrubIntro,
    replayIntro,
  } = useCollectivePlayback(theorem, spatialView);
  const [selected, setSelected] = useState(0);
  const [focus, setFocus] = useState<CollectiveFocus>("total");
  const p = useMemo(
    () => ({
      ...parameters,
      theorem,
      theta: theorem === 3 ? abstractionThreshold : parameters.theta,
    }),
    [parameters, theorem, abstractionThreshold],
  );

  const current = useMemo(() => sampleCollective(time, p), [time, p]);
  const samples = useMemo(() => sampleCollectiveSeries(SAMPLE_TIMES, p), [p]);
  const guarantee = useMemo(() => collectiveGuarantees(p), [p]);
  const potentialName = theorem === 2 ? "ℒ" : "ℒ_A";
  const thresholdName = theorem === 2 ? "θ" : "θ_A";
  const potentialTex = theorem === 2 ? "\\mathcal L" : "\\mathcal L_A";
  const change = (patch: Partial<CollectiveParameters>) => {
    reset();
    setParameters((old) => ({ ...old, ...patch }));
  };
  const changeTheta = (theta: number) => {
    if (theorem === 3) {
      reset();
      setAbstractionThreshold(theta);
    } else change({ theta });
  };
  const move = (index: number, point: Point) => {
    reset();
    const edited = { x: clamp(point.x, 0, 1), y: clamp(point.y, 0, 1) };
    setParameters((old) => ({
      ...old,
      initial: old.initial.map((v, i) => (i === index ? { ...edited } : v)),
      worlds: old.worlds.map((v, i) => (i === index ? { ...edited } : v)),
    }));
  };
  const preset = (index: number) => {
    change({
      gamma:
        index === 0 ? [0, 0, 0] : index === 2 ? [0.8, 0, 0] : [0.8, 0.8, 0.8],
      eta: DEFAULT_COLLECTIVE.eta,
    });
  };
  const transport = (
    <CollectiveTransport
      time={time}
      playing={playing}
      playbackRate={playbackRate}
      onToggle={togglePlayback}
      onReset={reset}
      onSeek={seek}
    />
  );

  return (
    <section
      className="cl-lab"
      id="experiment"
      aria-label={`定理${theorem}の実験`}
      data-testid="collective-lab"
    >
      <div className="cl-toolbar">
        <div>
          <span className="cl-kicker">COLLECTIVE DYNAMICS / 0{theorem}</span>
          <h2>
            {theorem === 2
              ? "共有は、どの条件で生まれるか。"
              : "合意の先に、何を共有するか。"}
          </h2>
        </div>
      </div>
      <CollectiveOriginalCard theorem={theorem} />
      <div className="cl-presets" aria-label="実験の設定例">
        {PRESETS.map((name, index) => (
          <button
            key={name}
            aria-label={name}
            onClick={() => preset(index)}
            data-testid={`cl-preset-${index}`}
          >
            <span>0{index + 1}</span>
            {name}
          </button>
        ))}
      </div>
      {theorem === 3 && (
        <p className="cl-hint">
          設定例の「LUBへの力」は η = {DEFAULT_COLLECTIVE.eta.toFixed(2)}
          から始めます。0に下げると、LUBへの力がない場合との違いを比べられます。
        </p>
      )}

      <div className="cl-main-grid">
        <article className="cl-panel cl-state-panel">
          <div className="cl-heading">
            <div>
              <span className="cl-kicker">SHARED REPRESENTATIONS</span>
              <h3>3人の共有表象</h3>
            </div>
            <span className="cl-tag">zᵢ ∈ [0, 1]²</span>
          </div>
          <div
            className="cl-spatial-switch"
            role="group"
            aria-label="共有表象の表示"
          >
            <button
              aria-pressed={spatialView === "2d"}
              onClick={() => {
                setSpatialView("2d");
                skipIntro();
              }}
            >
              2D 平面
            </button>
            <button
              aria-pressed={spatialView === "3d"}
              onClick={() => {
                if (spatialView === "2d") restoreIntro();
                setSpatialView("3d");
              }}
            >
              3D 地形
            </button>
          </div>
          {spatialView === "3d" ? (
            <CollectiveTerrain3D
              parameters={p}
              current={current}
              selected={selected}
              onSelect={setSelected}
              onMove={move}
              onEditStart={reset}
              playbackControls={
                compactLayout && !playbackOpen ? transport : undefined
              }
              introProgress={introProgress}
              onSkipIntro={skipIntro}
              onIntroChange={scrubIntro}
              onReplayIntro={replayIntro}
            />
          ) : (
            <CollectiveStateSpace2D
              parameters={p}
              current={current}
              samples={samples}
              selected={selected}
              focus={focus}
              onSelect={setSelected}
              onFocus={setFocus}
              onMove={move}
              onEditStart={reset}
            />
          )}
          {compactLayout && spatialView === "2d" && !playbackOpen && transport}
          <p className="cl-hint cl-center">
            点をドラッグ・矢印キーで移動すると、初期位置を変更できます。
            {theorem === 3 &&
              "世界 Wᵢ も更新し、LUBを再計算します。再生中の Wᵢ は固定です。"}
          </p>
          <div className="cl-position-editor">
            <div className="cl-agent-select" aria-label="編集する主体">
              {COLORS.map((color, i) => (
                <button
                  key={i}
                  aria-pressed={selected === i}
                  onClick={() => setSelected(i)}
                  style={{ borderColor: selected === i ? color : undefined }}
                >
                  主体 {i + 1}
                </button>
              ))}
            </div>
            {(["x", "y"] as const).map((axis) => (
              <label key={axis}>
                {axis === "x" ? "成分1" : "成分2"}
                <input
                  type="number"
                  min="0"
                  max="1"
                  step="0.01"
                  aria-label={`主体${selected + 1}の初期${axis}`}
                  value={Number(p.initial[selected][axis].toFixed(3))}
                  onChange={(e) => {
                    if (
                      e.target.value !== "" &&
                      Number.isFinite(e.target.valueAsNumber)
                    )
                      move(selected, {
                        ...p.initial[selected],
                        [axis]: e.target.valueAsNumber,
                      });
                  }}
                />
              </label>
            ))}
          </div>
        </article>

        <CollectiveTimeGraph
          parameters={p}
          current={current}
          samples={samples}
          playbackRate={playbackRate}
          focus={focus}
          onSelect={setFocus}
        />
      </div>

      {!compactLayout && !playbackOpen && transport}
      {playbackOpen && (
        <CollectivePlaybackDialog
          parameters={p}
          current={current}
          introProgress={introProgress}
          onSkipIntro={skipIntro}
          onReplayIntro={replayIntro}
          controls={transport}
          onClose={closePlayback}
        />
      )}

      <div className="cl-detail-grid">
        <CollectiveConditionsPanel
          parameters={p}
          thresholdName={thresholdName}
          onChange={change}
          onThetaChange={changeTheta}
        />
        <CollectiveGuaranteesPanel parameters={p} guarantee={guarantee} />
      </div>

      <CollectiveFormulaBar
        theorem={theorem}
        potentialTex={potentialTex}
        current={current}
        focus={focus}
        onFocus={setFocus}
        onSelectAgent={setSelected}
      />

      <CollectivePersonalPanel current={current} />

      <CollectiveAboutPanel
        theorem={theorem}
        potentialName={potentialName}
        thresholdName={thresholdName}
      />
    </section>
  );
}
