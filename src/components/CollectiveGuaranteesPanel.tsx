import type {
  CollectiveParameters,
  collectiveGuarantees,
} from "../model/collective";

type Props = {
  parameters: CollectiveParameters;
  guarantee: ReturnType<typeof collectiveGuarantees>;
};

export default function CollectiveGuaranteesPanel({
  parameters,
  guarantee,
}: Props) {
  const { theorem } = parameters;
  return (
    <article
      className="cl-panel cl-guarantee"
      data-testid="collective-guarantees"
    >
      <div className="cl-heading">
        <div>
          <span className="cl-kicker">WHAT IS GUARANTEED</span>
          <h3>減少と到達先を分ける</h3>
        </div>
      </div>
      <div className="cl-guarantee-rows">
        <div>
          <span>原典の結合条件（γ &gt; 0 で連結）</span>
          <b className={guarantee.connected ? "cl-yes" : "cl-no"}>
            {guarantee.connected ? "連結・正の下界あり" : "分断：該当条件外"}
          </b>
        </div>
        {theorem === 3 && (
          <div>
            <span>原典の抽象化係数 η &gt; 0</span>
            <b className={parameters.eta > 0 ? "cl-yes" : "cl-no"}>
              {parameters.eta > 0 ? "正の係数" : "η = 0：該当条件外"}
            </b>
          </div>
        )}
        <div>
          <span>この閉ループの散逸条件</span>
          <b className="cl-yes">成立：α = {guarantee.decayRate.toFixed(2)}</b>
        </div>
      </div>
      <h4 className="cl-limit-heading">この具体モデルの長時間極限</h4>
      <div className="cl-guarantee-rows">
        <div>
          <span>共有表象の全員一致</span>
          <b
            data-testid="cl-alignment"
            className={guarantee.alignment ? "cl-yes" : "cl-no"}
          >
            {guarantee.alignment ? "一致へ収束" : "一般には一致しない"}
          </b>
        </div>
        {theorem === 3 && (
          <div>
            <span>LUBへの収束</span>
            <b
              data-testid="cl-lub-guarantee"
              className={guarantee.lub ? "cl-yes" : "cl-no"}
            >
              {guarantee.lub ? "LUBへ収束" : "一般には到達しない"}
            </b>
          </div>
        )}
      </div>
      <p className="cl-hint" data-testid="cl-guarantee-reason">
        {guarantee.reason} 原典の全仮定の成立判定とは区別しています。
      </p>
    </article>
  );
}
