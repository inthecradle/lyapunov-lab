import type { CollectiveSample } from "../model/collective";
import {
  COLLECTIVE_COLORS as COLORS,
  formatCollectiveValue as fix,
} from "./collectivePresentation";

export default function CollectivePersonalPanel({
  current,
}: {
  current: CollectiveSample;
}) {
  return (
    <article className="cl-panel cl-personal">
      <div>
        <span className="cl-kicker">PERSONAL STABILITY</span>
        <h3>各主体は個人のTCZ内から開始</h3>
        <p>
          個人状態 rᵢ は初期時点から Vᵢ = 0 の領域 [−1, 1]
          にあり、その値を保ちます。それぞれ個人的に快適でも、共有表象 zᵢ
          は異なる位置から始まります。個人の安定と、集団の共有安定領域の閾値条件は別です。
        </p>
      </div>
      <div className="cl-personal-meters">
        {current.personal.map((r, i) => (
          <div key={i}>
            <div className="cl-meter-caption">
              <span style={{ color: COLORS[i] }}>主体 {i + 1}</span>
              <b>
                r = {r.toFixed(3)}{" "}
                <small>V = {fix(current.personalCosts[i])}</small>
              </b>
            </div>
            <div className="cl-meter-track">
              <span className="cl-stability-zone" />
              <i
                style={{
                  left: `${((r + 2.5) / 5) * 100}%`,
                  background: COLORS[i],
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </article>
  );
}
