import type { ReactNode } from "react";
import { TotemFigure } from "@/components/totem/Totem";

const Tick = () => (
  <svg viewBox="0 0 24 24" className="i-ok" aria-hidden="true">
    <circle cx="12" cy="12" r="9.5" />
    <path d="M8 12.5l3 3 5.5-6.5" />
  </svg>
);
const Person = () => (
  <svg viewBox="0 0 24 24" className="i-you" aria-hidden="true">
    <circle cx="12" cy="8" r="4" />
    <path d="M4 21c1-5 4-7 8-7s7 2 8 7" />
  </svg>
);
const Cross = () => (
  <svg viewBox="0 0 24 24" className="i-no" aria-hidden="true">
    <circle cx="12" cy="12" r="9.5" />
    <path d="M8.5 8.5l7 7M15.5 8.5l-7 7" />
  </svg>
);

function Me({ line }: { line: string }) {
  return (
    <div className="ui-me">
      <span>
        <TotemFigure tint="#f59e0b" />
      </span>
      <div>
        <b>You</b>
        {line}
      </div>
    </div>
  );
}

function WriteView() {
  return (
    <div className="ui ui-write">
      <div className="ui-card">
        <small>Topic</small>
        <p className="ui-field">Why projects slip</p>
        <small>Your take</small>
        <p className="ui-field ui-tall">It is decided in week one. Write the decisions down before anyone starts.</p>
        <small>Add if you like</small>
        <p className="ui-chips">
          <span>A link</span>
          <span>A file</span>
          <span>A voice note</span>
        </p>
      </div>
      <div className="ui-outs">
        <div className="ui-card ui-post">
          <b>Post</b>
          <i />
          <i />
          <i />
          <i />
        </div>
        <div className="ui-card ui-deck">
          <b>Carousel</b>
          <div>
            <span />
            <span />
            <span />
          </div>
        </div>
        <div className="ui-card ui-chart">
          <b>Infographic</b>
          <div>
            <span />
            <span />
            <span />
            <span />
          </div>
        </div>
      </div>
    </div>
  );
}

function ReviewView() {
  return (
    <div className="ui ui-review">
      <div className="ui-card">
        <Me line="Draft, ready to review" />
        <p>
          <mark>Projects fail in the first week, not the last.</mark>
        </p>
        <p>
          <mark>Eleven of fourteen buyers we spoke to said theirs slipped early,</mark> before anyone had written a
          decision down.
        </p>
        <p>
          <mark>The fix was one shared list before kickoff.</mark> Boring. It worked.
        </p>
      </div>
      <ul className="ui-card ui-checks">
        <li>
          <Person />
          <div>
            <b>Projects fail in the first week</b>Your opinion
          </div>
        </li>
        <li>
          <Tick />
          <div>
            <b>Eleven of fourteen buyers</b>Q4_interviews.pdf
          </div>
        </li>
        <li>
          <Cross />
          <div>
            <b className="cut">Agencies lose a third of their margin</b>No source found, so it was cut
          </div>
        </li>
        <li>
          <Tick />
          <div>
            <b>Sounds like you</b>No stock AI phrases found
          </div>
        </li>
      </ul>
    </div>
  );
}

function ScheduleView() {
  const days: { day: string; post?: string; kind?: string; time?: string; state?: string }[] = [
    { day: "Mon" },
    { day: "Tue", post: "Projects fail in the first week", kind: "Post", time: "9:00", state: "Approved" },
    { day: "Wed" },
    { day: "Thu", post: "Five decisions to write down", kind: "Carousel", time: "9:00", state: "Approved" },
    { day: "Fri", post: "Week one, in one picture", kind: "Infographic", time: "12:30", state: "Needs your yes" },
  ];
  return (
    <div className="ui ui-week">
      {days.map((d) => (
        <div key={d.day} data-empty={!d.post || undefined}>
          <small>{d.day}</small>
          {d.post && (
            <div className="ui-card" data-wait={d.state !== "Approved" || undefined}>
              <span>{d.kind}</span>
              <b>{d.post}</b>
              <em>{d.time}</em>
              <strong>{d.state}</strong>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

function PublishView() {
  return (
    <div className="ui ui-publish">
      <div className="ui-card">
        <Me line="Just now" />
        <p>Projects fail in the first week, not the last.</p>
        <p>Eleven of fourteen buyers we spoke to said theirs slipped early, before anyone had written a decision down.</p>
        <div className="ui-slide">Five decisions to write down before kickoff</div>
      </div>
      <ol className="ui-card ui-steps">
        <li>
          <b>Approved by you</b>8:41
        </li>
        <li>
          <b>Sent through LinkedIn&apos;s official API</b>9:00
        </li>
        <li>
          <b>Live on your profile</b>9:00
        </li>
      </ol>
    </div>
  );
}

const STAGES: { title: string; body: string; tone: string; view: ReactNode }[] = [
  {
    title: "Write three formats at once.",
    body: "Type a topic and your take. DraftLedger drafts the post, a carousel and an infographic together, in your voice.",
    tone: "peach",
    view: <WriteView />,
  },
  {
    title: "Review before anyone reads it.",
    body: "See where each sentence came from, fix what sounds off, and edit anything. Claims with no source are flagged.",
    tone: "sky",
    view: <ReviewView />,
  },
  {
    title: "Plan the whole week.",
    body: "Approve a post, pick a time and move on. The queue keeps the rest of your week in view.",
    tone: "mint",
    view: <ScheduleView />,
  },
  {
    title: "Publish without leaving.",
    body: "Text, PDF carousel or image goes straight to your profile through LinkedIn's official API.",
    tone: "rose",
    view: <PublishView />,
  },
];

// Four panels that stack over each other as you scroll: write, review, plan, publish.
export function StudioTour() {
  return (
    <section id="studio" className="tour" aria-labelledby="tour-title">
      <h2 id="tour-title" className="flight-title">
        One studio, start to <em>finish.</em>
      </h2>
      <ol className="tour-stack">
        {STAGES.map((s) => (
          <li key={s.title} data-tone={s.tone}>
            <div className="tour-text">
              <h3>{s.title}</h3>
              <p>{s.body}</p>
            </div>
            <div aria-hidden="true">{s.view}</div>
          </li>
        ))}
      </ol>
    </section>
  );
}
