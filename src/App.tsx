import { SeriesHeader, SeriesFooter } from "./components/SeriesChrome";
import { useState } from "react";
import IndividualLab from "./components/IndividualLab";
import CollectiveLab from "./components/CollectiveLab";
import "./theorem-navigation.css";

type TheoremNumber = 1 | 2 | 3;

type TheoremMeta = {
  number: TheoremNumber;
  label: string;
  formula: string;
  eyebrow: string;
  headingPrefix: string;
  headingHighlight: string;
  headingSuffix: string;
  asideLine1: string;
  asideLine2: string;
  roadmapTag: string;
  roadmapSummary: string;
};

const THEOREMS: readonly TheoremMeta[] = [
  {
    number: 1,
    label: "個人の安定",
    formula: "V → TCZ",
    eyebrow: "INDIVIDUAL STABILITY",
    headingPrefix: "なぜ、",
    headingHighlight: "TCZ",
    headingSuffix: "へ収束するのか。",
    asideLine1: "点を動かし、条件を変える。",
    asideLine2: "「減少」から「収束」へのつながりを",
    roadmapTag: "01 / INDIVIDUAL",
    roadmapSummary: "個人の安定性",
  },
  {
    number: 2,
    label: "共有する安定",
    formula: "ℒ → Shared-TCZ",
    eyebrow: "SHARED STABILITY",
    headingPrefix: "個人の安定から、",
    headingHighlight: "共有",
    headingSuffix: "へ。",
    asideLine1: "結合を変え、残差を見比べる。",
    asideLine2: "「減少」から「収束」へのつながりを",
    roadmapTag: "02 / SHARED",
    roadmapSummary: "個人評価＋主体間の不一致",
  },
  {
    number: 3,
    label: "抽象的な共有",
    formula: "ℒ_A → LUB",
    eyebrow: "SHARED ABSTRACTION",
    headingPrefix: "共有する世界を、",
    headingHighlight: "LUB",
    headingSuffix: "へ。",
    asideLine1: "結合を変え、残差を見比べる。",
    asideLine2: "合意と包摂の違いを",
    roadmapTag: "03 / ABSTRACTION",
    roadmapSummary: "共有する安定＋LUBからの残差",
  },
];

export default function App() {
  const [theorem, setTheorem] = useState<TheoremNumber>(1);
  const currentTheorem = THEOREMS[theorem - 1];

  return (
    <div className="app-shell">
      <a className="skip-link" href="#experiment">
        実験へ進む
      </a>
      <SeriesHeader lab="lyapunov" theoremLabel={`0${theorem}`} />

      <main>
        <nav className="theorem-navigation" aria-label="定理を選ぶ">
          {THEOREMS.map(({ number, label, formula }) => (
            <button
              key={number}
              aria-pressed={theorem === number}
              aria-label={`定理${number}：${label}`}
              onClick={() => setTheorem(number)}
            >
              <span className="theorem-number">0{number}</span>
              <span>
                <strong>{label}</strong>
                <small>{formula}</small>
              </span>
            </button>
          ))}
        </nav>
        <section className="intro">
          <div>
            <p className="eyebrow mint">
              <span className="status-dot" /> EXPERIMENT 0{theorem}{" "}
              <span className="divider">/</span> {currentTheorem.eyebrow}
            </p>
            <h1>
              {currentTheorem.headingPrefix}
              <span>{currentTheorem.headingHighlight}</span>
              {currentTheorem.headingSuffix}
            </h1>
            <p className="intro-copy">
              数式を動かす。証明を動かす。収束を目で見る。
            </p>
          </div>
          <div className="intro-aside">
            <span className="vertical-rule" />
            <p>
              {currentTheorem.asideLine1}
              <br />
              {currentTheorem.asideLine2}
              <br />
              ひとつずつ確かめる実験室です。
            </p>
          </div>
        </section>

        {theorem === 1 ? (
          <IndividualLab />
        ) : (
          <CollectiveLab theorem={theorem} />
        )}

        <section className="roadmap" aria-label="3つの定理の比較">
          <span className="eyebrow">ONE STRUCTURE. THREE PERSPECTIVES.</span>
          <div>
            {THEOREMS.map(({ number, roadmapTag, formula, roadmapSummary }) => (
              <article key={number} className="available">
                <span>{roadmapTag}</span>
                <h3>{formula}</h3>
                <p>
                  {roadmapSummary} <b>定理{number}</b>
                </p>
              </article>
            ))}
          </div>
        </section>
      </main>
      <SeriesFooter lab="lyapunov" />
    </div>
  );
}
