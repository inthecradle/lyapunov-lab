import { EDGE_PAIRS, type CollectiveSample } from "../model/collective";
import { MathText } from "./MathToken";
import {
  formatCollectiveValue as fix,
  type CollectiveFocus,
} from "./collectivePresentation";

type Props = {
  theorem: 2 | 3;
  potentialTex: string;
  current: CollectiveSample;
  focus: CollectiveFocus;
  onFocus: (focus: CollectiveFocus) => void;
  onSelectAgent: (index: number) => void;
};

export default function CollectiveFormulaBar({
  theorem,
  potentialTex,
  current,
  focus,
  onFocus,
  onSelectAgent,
}: Props) {
  return (
    <div className="cl-panel cl-formula" aria-label="ポテンシャルの内訳">
      <button aria-pressed={focus === "total"} onClick={() => onFocus("total")}>
        <MathText tex={potentialTex} />
      </button>
      <span>=</span>
      <button
        aria-pressed={focus === "individual"}
        onClick={() => onFocus("individual")}
      >
        <MathText tex={"\\sum_i V_i(x_i,t)"} />
      </button>
      <span>+</span>
      <button
        aria-pressed={focus === "social"}
        onClick={() => onFocus("social")}
      >
        <MathText tex={"\\sum_{i,j}\\gamma_{ij}S_{ij}(x_i,x_j)"} />
      </button>
      {theorem === 3 && (
        <>
          <span>+</span>
          <button
            aria-pressed={focus === "abstraction"}
            onClick={() => onFocus("abstraction")}
          >
            <MathText tex={"\\eta A(x)"} />
          </button>
        </>
      )}
      <div className="cl-term-values">
        {EDGE_PAIRS.map(([a, b], i) => (
          <button
            key={i}
            aria-pressed={focus === `pair${i}`}
            onClick={() => onFocus(`pair${i}`)}
            data-testid={`collective-pair-${i}`}
          >
            S{a + 1}
            {b + 1} <b>{fix(current.pairCosts[i])}</b>
          </button>
        ))}
        {theorem === 3 &&
          current.abstractionCosts.map((v, i) => (
            <button
              key={`a${i}`}
              aria-pressed={focus === `abstract${i}`}
              onClick={() => {
                onFocus(`abstract${i}`);
                onSelectAgent(i);
              }}
            >
              A{i + 1} <b>{fix(v)}</b>
            </button>
          ))}
      </div>
    </div>
  );
}
