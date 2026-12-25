import { TotemFigure, TotemHome } from "@/components/totem/Totem";

// The paper plane as a drawing, for places without the 3D scene. Tally sits between its two wings.
export function PaperPlane({ className = "", live = false }: { className?: string; live?: boolean }) {
  return (
    <div className={`plane ${className}`} aria-hidden={live ? undefined : true}>
      <svg viewBox="0 0 340 150" className="plane-far" aria-hidden="true">
        <path d="M40 24L336 66L116 82Z" className="plane-paper" />
        <path d="M116 82L336 66L108 116Z" className="plane-shade" />
      </svg>
      {live ? (
        <TotemHome className="tt-plane" />
      ) : (
        <span className="plane-tally">
          <TotemFigure tint="#f59e0b" />
        </span>
      )}
      <svg viewBox="0 0 340 150" className="plane-near" aria-hidden="true">
        <path d="M6 128L336 66L112 88Z" className="plane-paper" />
      </svg>
    </div>
  );
}
