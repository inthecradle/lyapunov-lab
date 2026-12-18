import { MathText } from "./MathToken";

export default function CollectiveOriginalCard({
  theorem,
}: {
  theorem: 2 | 3;
}) {
  return (
    <article className="cl-panel cl-original">
      <span className="cl-kicker">
        ORIGINAL FORMULATION / §2 · A.{theorem === 2 ? "3" : "4"}
      </span>
      <h3>原典の定理{theorem}：制御方策と収束先</h3>
      <div className="cl-equation" data-testid="paper-formula">
        <MathText
          tex={
            theorem === 2
              ? "\\pi_i=\\mathop{\\arg\\min}_{u_i(t)}\\int_0^T\\!\\left(V_i(x_i(t),t)+\\sum_j\\gamma_{ij}S_{ij}(x_i,x_j)\\right)dt\\quad\\Rightarrow\\quad x^*(t)\\to\\mathrm{TCZ}^{shared}"
              : "\\pi_i=\\mathop{\\arg\\min}_{u_i(t)}\\mathbb E\\int_0^T\\!\\left(V_i+\\sum_j\\gamma_{ij}S_{ij}+\\eta_i A(x_i(t))\\right)dt"
          }
        />
      </div>
      {theorem === 3 && (
        <div className="cl-equation">
          <MathText
            tex={
              "A(x)=0\\iff\\varphi(x)=\\mathrm{LUB}(W_1,\\ldots,W_N)\\quad\\Rightarrow\\quad x^*(t)\\to\\mathrm{LUB}(W_1,\\ldots,W_N)"
            }
          />
        </div>
      )}
      <p>
        原典の仮定：{theorem === 2 ? "A1〜A5" : "A1〜A6"}
        。下の表示は、これらすべてを自動検証したことを示すものではありません。
      </p>
      <p>
        数値化の設定：原典は評価関数と閉ループの具体形を一意に指定していません。ここでは具体的な関数と勾配流を採用します。最適制御の解を求める機能ではありません。
      </p>
      <details className="cl-numerical-settings">
        <summary>数値化の設定</summary>
        <div className="cl-equation">
          <MathText
            tex={
              "x_i=(r_i,z_i),\\quad\\varphi_i(x_i)=z_i,\\quad V_i=\\tfrac12\\operatorname{dist}(r_i,[-1,1])^2,\\quad S_{ij}=\\tfrac12\\lVert z_i-z_j\\rVert^2"
            }
          />
        </div>
        <p>
          rᵢ は個人状態、zᵢ は共有表象です。[−1, 1] は Vᵢ = 0
          の領域であり、合計が閾値以下となる共有安定領域とは別です。世界 Wᵢ
          は主体の初期位置と一緒に設定し、再生中は固定します。動く認知状態 xᵢ
          と区別します。
        </p>
        <p>
          γᵢⱼ = γⱼᵢ、Sᵢᵢ = 0 とし、原典の Σᵢⱼ
          は順序付きの全組を合計します。各ペアを両方向で数えるため、社会的費用は
          2Σᵢ&lt;ⱼγᵢⱼSᵢⱼ です。
        </p>
        {theorem === 3 && (
          <>
            <div className="cl-equation">
              <MathText
                tex={
                  "A(x)=\\sum_i A_i,\\quad A_i=\\tfrac12\\lVert z_i-L\\rVert^2,\\quad L=\\mathrm{LUB}(W_1,W_2,W_3),\\quad\\eta_i=\\eta"
                }
              />
            </div>
            <p>
              LUBの位置が既知で、認識論的不確実性がない決定論的な場合を表示します。原典の期待値
              𝔼 は、この場合に恒等作用となります。
            </p>
          </>
        )}
      </details>
    </article>
  );
}
