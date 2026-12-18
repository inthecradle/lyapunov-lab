import { EDGE_PAIRS, type CollectiveParameters } from "../model/collective";

type Props = {
  parameters: CollectiveParameters;
  thresholdName: string;
  onChange: (patch: Partial<CollectiveParameters>) => void;
  onThetaChange: (theta: number) => void;
};

export default function CollectiveConditionsPanel({
  parameters,
  thresholdName,
  onChange,
  onThetaChange,
}: Props) {
  const { theorem } = parameters;
  return (
    <article className="cl-panel cl-controls">
      <div className="cl-heading">
        <div>
          <span className="cl-kicker">CONDITIONS</span>
          <h3>力とつながりを変える</h3>
        </div>
        <span className="cl-tag">変更すると t = 0</span>
      </div>
      {EDGE_PAIRS.map(([a, b], i) => (
        <label className="cl-slider" key={i}>
          <span>
            主体 {a + 1} ↔ {b + 1}
            <b>
              γ{a + 1}
              {b + 1} = γ{b + 1}
              {a + 1} = {parameters.gamma[i].toFixed(2)}
            </b>
          </span>
          <input
            type="range"
            min="0"
            max="2"
            step="0.05"
            value={parameters.gamma[i]}
            aria-label={`結合係数 γ${a + 1}${b + 1}`}
            onChange={(e) =>
              onChange({
                gamma: parameters.gamma.map((v, j) =>
                  j === i ? Number(e.target.value) : v,
                ),
              })
            }
          />
        </label>
      ))}
      <p className="cl-hint">
        各係数を0にすると、そのペアの結合が切れます。
        {theorem === 2 &&
          "γを変えた費用の差を比較できるよう、3Dの高さの基準とグラフの目盛りを揃えています。一部のγだけを強くした場合、下界Qの地形が変わらなくても、実際の費用と動きは変わります。"}
      </p>
      {theorem === 3 && (
        <label className="cl-slider">
          <span>
            LUBへの力 <b>η = {parameters.eta.toFixed(2)}</b>
          </span>
          <input
            type="range"
            min="0"
            max="2"
            step="0.05"
            value={parameters.eta}
            aria-label="LUBへの力"
            onChange={(e) => onChange({ eta: Number(e.target.value) })}
          />
        </label>
      )}
      <label className="cl-slider">
        <span>
          安定領域の閾値{" "}
          <b>
            {thresholdName} = {parameters.theta.toFixed(2)}
          </b>
        </span>
        <input
          type="range"
          min="0"
          max={theorem === 3 ? 0.3 : 1}
          step="0.01"
          value={parameters.theta}
          aria-label="安定領域の閾値"
          onChange={(e) => onThetaChange(Number(e.target.value))}
        />
      </label>
    </article>
  );
}
