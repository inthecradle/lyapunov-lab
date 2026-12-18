import { useMemo, useState } from "react";
import StateSpace from "./StateSpace";
import TimeGraph from "./TimeGraph";
import ParameterControls from "./ParameterControls";
import IndividualFormulaStrip from "./IndividualFormulaStrip";
import IndividualProofPanel from "./IndividualProofPanel";
import {
  DEFAULT_PARAMETERS,
  DURATION,
  guarantees,
  dynamicsOf,
  viewportPotential,
  sampleAt,
  type Parameters,
} from "../model/lyapunov";
import { MATH_HELP, type MathId } from "../interaction";
import ExperimentControls, {
  presetsForStudy,
  type Study,
} from "./ExperimentControls";
import { experimentProof } from "../experimentProof";
import { invariantParameters } from "../model/invariance";
import { useIndividualPlayback } from "../hooks/useIndividualPlayback";

type Mode = "intuition" | "math" | "proof";
const MODE_LABELS: Record<Mode, string> = {
  intuition: "直感",
  math: "数式",
  proof: "証明",
};
const MODE_DESCRIPTIONS: Record<Mode, string> = {
  intuition: "図と文章を中心に表示します。数式の一覧と証明中の式を省略します。",
  math: "図と数式を対応させて確認できます。式を選ぶと、図の対応箇所が光ります。",
  proof: "証明の手順を強調表示します。左右ボタンで段階ごとに確認できます。",
};

export default function IndividualLab() {
  const [params, setParams] = useState<Parameters>(DEFAULT_PARAMETERS);
  const [study, setStudy] = useState<Study>("comparison");
  const proofSteps = useMemo(
    () => experimentProof(params, study),
    [params, study],
  );
  const validity = useMemo(() => guarantees(params), [params]);
  const dynamics = dynamicsOf(params);
  const { time, playing, play, pause, seek, setTime } = useIndividualPlayback();
  const [mode, setMode] = useState<Mode>("math");
  const [step, setStep] = useState(0);
  const [active, setActive] = useState<MathId | null>("x");
  const [quiz, setQuiz] = useState<string | null>(null);
  const current = useMemo(() => sampleAt(time, params), [time, params]);
  const initial = useMemo(() => sampleAt(0, params), [params]);
  const outside = initial.residual > 1e-10;
  const displayResidual =
    current.positiveResidual /
    Math.max(
      initial.positiveResidual,
      viewportPotential(params) - params.theta,
      0.001,
    );

  const selectStep = (value: number) => {
    pause();
    setStep(value);
    setActive(proofSteps[value].focus);
    setTime(value * 2);
  };
  const changeParams = (next: Parameters, nextStudy: Study = study) => {
    pause();
    setParams(nextStudy === "invariance" ? invariantParameters(next) : next);
    setTime(0);
    setStep(0);
    setQuiz(null);
  };
  const changeStudy = (next: Study) => {
    setStudy(next);
    changeParams(presetsForStudy(next, params), next);
    setActive(
      next === "lasalle" ? "derivative" : next === "invariance" ? "theta" : "x",
    );
    setQuiz(null);
  };
  const reset = () => {
    pause();
    setTime(0);
    setStep(0);
    setActive("x");
  };

  return (
    <section id="experiment" className="experiment" aria-label="定理1の実験">
      <div className="experiment-toolbar">
        <div className="experiment-label">
          <span className="status-dot" />
          <b>THEOREM 01 LAB</b>
          <span className="model-tag">教育用モデル</span>
        </div>
        <div className="segmented" role="group" aria-label="表示モード">
          {(["intuition", "math", "proof"] as Mode[]).map((item) => (
            <button
              key={item}
              aria-pressed={mode === item}
              aria-describedby="display-mode-help"
              title={MODE_DESCRIPTIONS[item]}
              onClick={() => {
                pause();
                setMode(item);
              }}
            >
              {MODE_LABELS[item]}
            </button>
          ))}
        </div>
      </div>

      <p
        id="display-mode-help"
        className="display-mode-help"
        aria-live="polite"
      >
        表示モード：{MODE_LABELS[mode]} — {MODE_DESCRIPTIONS[mode]}
      </p>

      <ExperimentControls
        study={study}
        params={params}
        time={time}
        current={current}
        validity={validity}
        onStudyChange={changeStudy}
        onChange={changeParams}
        onSelect={setActive}
      />

      <div className="visual-grid">
        <section
          className={`panel state-panel ${["V", "theta", "omega", "x"].includes(active ?? "") ? "connected" : ""}`}
        >
          <div className="panel-heading">
            <div>
              <span className="eyebrow">STATE SPACE</span>
              <h2>ポテンシャルの地形をたどる</h2>
            </div>
            <span className="coordinate-tag">V = x₁² + b x₂²</span>
          </div>
          <StateSpace
            params={params}
            time={time}
            current={current}
            active={active}
            onSelect={setActive}
            onInitialChange={(nextInitial) =>
              changeParams({ ...params, initial: nextInitial })
            }
          />
          <div className="state-legend">
            <span>
              <i className="dot-key" />
              現在の状態
            </span>
            <span>
              <i className="area-key" />
              TCZ
            </span>
            <span>
              <i className="line-key actual" />
              軌跡
            </span>
            <span>
              <i className="line-key future" />
              この先の軌道
            </span>
          </div>
          <div className="state-values">
            <button
              onClick={() => setActive("x")}
              className={active === "x" ? "lit-text" : ""}
            >
              <span>x(t)</span>
              <b data-testid="coordinates">
                ({current.point.x.toFixed(2)}, {current.point.y.toFixed(2)})
              </b>
            </button>
            <button
              onClick={() => setActive("V")}
              className={active === "V" ? "lit-text" : ""}
            >
              <span>V(x(t))</span>
              <b data-testid="potential-value">{current.value.toFixed(3)}</b>
            </button>
            <button
              onClick={() => setActive("theta")}
              className={active === "theta" ? "lit-text" : ""}
            >
              <span>θ</span>
              <b>{params.theta.toFixed(2)}</b>
            </button>
          </div>
        </section>

        <div className="transport panel">
          <button
            className="play-button"
            onClick={play}
            aria-label={playing ? "一時停止" : "シミュレーションを再生"}
          >
            <span aria-hidden="true">{playing ? "Ⅱ" : "▶"}</span>
            {playing ? "一時停止" : time >= DURATION ? "もう一度" : "再生"}
          </button>
          <button
            className="reset-button"
            onClick={reset}
            title="時間と証明をリセット"
            aria-label="リセット"
          >
            ↺
          </button>
          <label className="timeline">
            <span className="sr-only">時間</span>
            <input
              aria-label="時間"
              type="range"
              min="0"
              max={DURATION}
              step=".01"
              value={time}
              onChange={(e) => seek(Number(e.target.value))}
            />
            <span className="timeline-labels">
              <span>0</span>
              <span>モデル時間 t</span>
              <span>{DURATION}</span>
            </span>
          </label>
          <output className="time-output" data-testid="time-output">
            {time.toFixed(2)}
            <small> / {DURATION.toFixed(2)}</small>
          </output>
        </div>

        <section
          className={`panel graph-panel ${["y", "derivative", "alpha", "comparison"].includes(active ?? "") ? "connected" : ""}`}
        >
          <div className="panel-heading">
            <div>
              <span className="eyebrow">LYAPUNOV / TIME VIEW</span>
              <h2>評価量の変化を追う</h2>
            </div>
            <span className="live-label">
              {playing ? "● RUNNING" : "○ PAUSED"}
            </span>
          </div>
          <TimeGraph
            params={params}
            time={time}
            current={current}
            validity={validity}
            active={active}
            onSelect={setActive}
            onTimeChange={seek}
          />
          <button
            className={`residual-card ${active === "y" ? "selected" : ""}`}
            onClick={() => setActive("y")}
          >
            <div>
              <span className="eyebrow">REMAINING POTENTIAL</span>
              <b>
                外側に残る量 <span>y₊ = max(y, 0)</span>
              </b>
            </div>
            <strong>
              {current.positiveResidual < 0.001 && current.positiveResidual > 0
                ? "< 0.001"
                : current.positiveResidual.toFixed(3)}
            </strong>
            <div className="residual-track">
              <span
                style={{
                  width: `${Math.min(100, displayResidual * 100)}%`,
                }}
              />
            </div>
          </button>
        </section>
      </div>

      {mode !== "intuition" && (
        <IndividualFormulaStrip
          params={params}
          study={study}
          validity={validity}
          active={active}
          onSelect={setActive}
        />
      )}

      <div className="interaction-note" aria-live="polite">
        <span className="note-icon">⌘</span>
        <div>
          <b>{active ? MATH_HELP[active].label : "数式と図をつなぐ"}</b>
          <span>
            {active
              ? active === "comparison" && !validity.comparison
                ? "現在の場では、このαによる指数上限を使いません。灰色の破線が表示される場合は、正常な場との比較用の参考曲線です。"
                : active === "alpha" && !validity.comparison
                  ? "このαは場や比較用の曲線を設定する係数です。現在の場の指数上限を保証する値ではありません。"
                  : MATH_HELP[active].text
              : "数式や図の要素を選ぶと、対応する対象が光ります。"}
          </span>
        </div>
      </div>

      <ParameterControls
        params={params}
        active={active}
        onChange={changeParams}
      />

      <IndividualProofPanel
        params={params}
        study={study}
        validity={validity}
        proofSteps={proofSteps}
        step={step}
        initialOutside={outside}
        showFormulas={mode !== "intuition"}
        emphasizeProof={mode === "proof"}
        onStepSelect={selectStep}
      />

      {study === "comparison" && dynamics === "drift" && (
        <section className="understanding panel">
          <div>
            <span className="eyebrow">A QUESTION TO TAKE WITH YOU</span>
            <h2>TCZ内でVが増えたら、領域から出たことになる？</h2>
            <p>前方不変性は、Vの単調減少を要求する性質ではありません。</p>
          </div>
          <div className="quiz-options">
            <button
              aria-pressed={quiz === "increase"}
              onClick={() => setQuiz("increase")}
            >
              Vが増えたらTCZの外に出る
            </button>
            <button
              aria-pressed={quiz === "within"}
              onClick={() => setQuiz("within")}
            >
              θ以下ならTCZ内に留まっている
            </button>
          </div>
          {quiz && (
            <p
              className={`quiz-feedback ${quiz === "within" ? "correct" : ""}`}
              role="status"
            >
              {quiz === "within"
                ? "そのとおりです。"
                : "領域を決めるθと比べてみましょう。"}
              Vが増減しても、V ≤
              θを保てばTCZ内に留まっています。漂遊の軌道は、この性質を図示するために追加したモデルです。
            </p>
          )}
        </section>
      )}

      {study === "comparison" && dynamics === "normal" && (
        <section className="understanding panel">
          <div>
            <span className="eyebrow">A QUESTION TO TAKE WITH YOU</span>
            <h2>境界へ近づく点は、いつか中に入る？</h2>
            <p>初期状態がTCZの外側にある、このモデルで考えてみましょう。</p>
          </div>
          <div className="quiz-options">
            <button
              aria-pressed={quiz === "enter"}
              onClick={() => setQuiz("enter")}
            >
              有限時間で中に入る
            </button>
            <button
              aria-pressed={quiz === "approach"}
              onClick={() => setQuiz("approach")}
            >
              近づき続けても、外側にいられる
            </button>
          </div>
          {quiz && (
            <p
              className={`quiz-feedback ${quiz === "approach" ? "correct" : ""}`}
              role="status"
            >
              {quiz === "approach"
                ? "そのとおりです。"
                : "指数関数の形を見てみましょう。"}{" "}
              y(0) &gt; 0 なら、y(0)e⁻ᵝᵗ
              はどの有限時刻でも正です。距離が0へ近づくことと、中に入ることは区別できます。
            </p>
          )}
        </section>
      )}

      <section id="about" className="about-section">
        <details>
          <summary>
            このモデルの前提と出典 <span>＋</span>
          </summary>
          <div className="about-content">
            <p>
              このアプリは、苫米地定理1に関わるLyapunov型の収束構造を学ぶための教育用モデルです。二次関数と状態の動きは、この教材で選んだ具体例です。人の認知をこの二次元方程式で表したものではありません。
            </p>
            <p>
              参考：苫米地英人『A Unified Theory of Latent Potentials:
              Homeostasis and Cognitive Warfare』公開版（
              <a
                href="https://tomabechi.jp/TomabechiNDUpaperJApublic.pdf"
                target="_blank"
                rel="noopener noreferrer"
              >
                日本語公開版PDF
              </a>
              ）§2.7〜2.10、および『
              <a
                href="https://tomabechi.jp/CognitiveLatentPotentialFreeEnergyTheoryJA.html"
                target="_blank"
                rel="noopener noreferrer"
              >
                認知潜在ポテンシャル自由エネルギー理論
              </a>
              』の統一収束補題・定理1。本アプリは最適制御問題の求解や定理1全体の証明を行うものではありません。
            </p>
            <h3>TCZへの到達と内部の漂遊</h3>
            <p>
              標準表示では、外側でV̇ =
              −βVとする具体例を使い、有限時間でθに到達させます。内部へ進んだ後は、位置と速度を連続につないだ楕円軌道を使います。Vが上下しながらθ以下に留まるこの漂遊は、教材のために追加した挙動です。内部の動きや有限時間到達を、元の比較不等式だけから導いたものではありません。
            </p>
            <h3>境界へ漸近する比較例で使う条件</h3>
            <ul>
              <li>
                V(x) = x₁² + b x₂²、b &gt; 0。閾値θ &gt;
                0は各実験中に固定します。
              </li>
              <li>
                外側で ẏ = −βy、β = α(1+δ) ≥ α &gt;
                0。内側ではVを一定に保ちます。
              </li>
              <li>ベクトル場は局所Lipschitz連続で、軌道は有界です。</li>
              <li>
                距離の上限は y₊ / ((√V +
                √θ)√min(1,b))。この評価から集合への収束を示します。
              </li>
            </ul>
            <p>
              積分コストの最小化だけから減少条件は導きません。回転があると境界付近を周回し続け、一点へ止まるとは限りません。表示値が丸められて0になっても、有限時間の到達を意味しません。
            </p>
            <p>
              条件を壊す実験では、標準モデルの保証を引き継ぎません。前方不変性の実験では、局所Lipschitzな場と滑らかな境界上の向きを確認します。
            </p>
            <p>
              現在の距離上限：
              <b>{current.distanceBound.toPrecision(4)}</b>
              （楕円への最短距離そのものではありません）。
            </p>
          </div>
        </details>
      </section>
    </section>
  );
}
