type Props = {
  theorem: 2 | 3;
  potentialName: string;
  thresholdName: string;
};

export default function CollectiveAboutPanel({
  theorem,
  potentialName,
  thresholdName,
}: Props) {
  return (
    <article className="cl-panel cl-explanation" id="about">
      <span className="cl-kicker">THRESHOLD & CONVERGENCE</span>
      <h3>共有安定領域と、厳密な一致を区別する</h3>
      <p>
        原典の付録A.{theorem === 2 ? "3" : "4"}は、複合ポテンシャル{" "}
        {potentialName} が閾値 {thresholdName}{" "}
        以下になる集合への接近を扱います。非負分解から、その集合内では有効な結合について
        Sᵢⱼ ≤ {thresholdName}/γᵢⱼ と評価できます。
        {theorem === 3 && "さらに η > 0 なら A(x) ≤ θ_A/η です。"}
      </p>
      <p>
        正の閾値だけでは不一致やLUB残差が厳密に0になるとは言えません。原典の零極限には、閾値を0へ下げる列などの追加条件があります。ここで動かす勾配流は、費用が0へ収束する特殊な具体化です。分断していれば、費用が0でも別の集団どうしの表象は揃わない場合があります。
      </p>
      <p className="cl-source">
        原典：苫米地英人{" "}
        <a
          href="https://tomabechi.jp/TomabechiEvolution5theoremsJA.html"
          target="_blank"
          rel="noopener noreferrer"
        >
          苫米地進化論（5定理版）・2026年7月12日更新 ↗
        </a>{" "}
        §2、基本仮定A1〜A6、付録A.3・A.4。
      </p>
    </article>
  );
}
