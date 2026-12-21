import { FileText, ArrowUpRight } from "lucide-react";
import { Mark } from "@/components/common/Brand";
import { Wind } from "./Wind";
import { SAMPLE_QUESTION } from "@/lib/document/limits";

export function Preview() {
  return (
    <div className="scene">
      <div className="paper-back" />
      <article className="paper">
        <div className="flex items-center justify-between font-semibold tracking-[.12em] text-[#526b69]">
          <span className="flex items-center gap-1.5">
            <FileText size={14} /> FIELD NOTES
          </span>
          <span>02 / 03</span>
        </div>
        <h2>Wind farm review</h2>
        <div className="overflow-hidden rounded-md">
          <Wind />
        </div>
        <div className="excerpt">
          <mark>Energy output increased by 18%</mark> after the team adjusted
          the turbine blades.
        </div>
        <div className="rule-line" />
        <div className="rule-line w-3/4" />
      </article>
      <div className="example-question">{SAMPLE_QUESTION}</div>
      <div className="example-answer">
        <div className="flex items-center gap-2 font-bold">
          <Mark size={22} /> AgentForge AI
        </div>
        <p>
          Output rose by <strong>18%</strong> after the team adjusted the
          turbine blades.
        </p>
        <a
          href="/Wind-farm-review.pdf#page=2"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 rounded-md bg-[#e7f4e9] px-2 py-1 text-xs font-bold text-[#176a56]"
        >
          <FileText size={13} /> Page 2 <ArrowUpRight size={13} />
        </a>
      </div>
    </div>
  );
}
