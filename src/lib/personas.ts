import type { PersonaSlug } from "./types";

export interface PersonaPageData {
  slug: PersonaSlug;
  navLabel: string;
  kicker: string;
  metaTitle: string;
  metaDescription: string;
  heroTitleStart: string;
  heroTitleAccent: string;
  heroSubtitle: string;
  stallsTitle: string;
  stalls: { title: string; description: string }[];
  stepsTitle: string;
  steps: { title: string; description: string }[];
  faqTitle: string;
  faqs: { question: string; answer: string }[];
  alsoTitle: string;
  alsoSubtitle: string;
  footerCtaTitle: string;
  footerCtaSubtitle: string;
  defaultTake: string;
}

export const PERSONAS: Record<PersonaSlug, PersonaPageData> = {
  founders: {
    slug: "founders",
    navLabel: "Founders & consultants",
    kicker: "DraftLedger for founders & consultants · Open Source (MIT)",
    metaTitle: "Open-Source LinkedIn Content Studio for Founders & Consultants · DraftLedger",
    metaDescription:
      "Built by Ashwit Raj. Turn founder notes, client lessons, and source material into LinkedIn posts, PDF carousels, and PNG infographics. Free, open source, and ready to self-host.",
    heroTitleStart: "Stay visible to buyers every week.",
    heroTitleAccent: "Without staring at a blank page.",
    heroSubtitle:
      "Your best LinkedIn posts come from real work—customer conversations, hard-won lessons, and opinions on your industry. DraftLedger turns a two-sentence take and your source material into finished posts, PDF carousels, and infographics you actually want to put your name on—100% open source and free for anyone to use.",
    stallsTitle: "What gets in the way for founders & consultants.",
    stalls: [
      {
        title: "Consistency drops the moment client work gets busy",
        description:
          "You know LinkedIn brings warm inbound leads, but posting slips to the bottom of the list during launches and delivery weeks.",
      },
      {
        title: "AI writers flatten your personality",
        description:
          "Consultants and founders win deals on judgment and voice. If your posts sound like everyone else's AI prompt, buyers scroll past.",
      },
      {
        title: "Carousels and visuals take too long to format",
        description:
          "Writing the post is only half the job—turning an insight into a clean carousel or infographic usually stalls in design tools.",
      },
    ],
    stepsTitle: "From source material to approved LinkedIn schedule.",
    steps: [
      {
        title: "Start with your take, not a blank cursor",
        description:
          "Drop in a link, note, or source plus two sentences on what you actually think.",
      },
      {
        title: "Get on-voice posts, carousels, and infographics",
        description:
          "Drafts stay grounded in your sources and your framing—no invented statistics or generic filler.",
      },
      {
        title: "Approve in minutes and queue the week",
        description:
          "Review every word, approve what you stand behind, and let DraftLedger schedule it via LinkedIn's official API.",
      },
    ],
    faqTitle: "Common questions from founders & consultants.",
    faqs: [
      {
        question: "Will my posts sound like generic AI?",
        answer:
          "No. Drafts start from your own two-sentence point of view and the sources you attach, and nothing publishes until you review and approve it.",
      },
      {
        question: "Is DraftLedger really free and open source?",
        answer:
          "Yes. Created by Ashwit Raj under the MIT License—anyone can use the live Studio, fork the repository, bring their own LLM or LinkedIn keys, or run it completely offline with the built-in grounded synthesizer.",
      },
    ],
    alsoTitle: "Founders & consultants",
    alsoSubtitle: "Steady visibility & buyer pipeline",
    footerCtaTitle: "Turn your real expertise into steady inbound leads.",
    footerCtaSubtitle:
      "Use DraftLedger free in the browser or clone the open-source repo to run on your own stack.",
    defaultTake:
      "Buyers don't book a call because you posted five times this week—they book because one post named the exact mess they're dealing with. Grounding every post in real client delivery beats chasing vanity impressions.",
  },
  "b2b-teams": {
    slug: "b2b-teams",
    navLabel: "B2B teams",
    kicker: "DraftLedger for B2B teams · Open Source (MIT)",
    metaTitle: "Open-Source LinkedIn Content Studio for B2B Teams · DraftLedger",
    metaDescription:
      "Turn product updates, customer research, and executive takes into credible LinkedIn posts, carousels, and infographics.",
    heroTitleStart: "Build buyer trust before the demo.",
    heroTitleAccent: "With insights grounded in real work.",
    heroSubtitle:
      "Turn customer research, release notes, and subject-matter interviews into crisp LinkedIn posts, carousels, and infographics your executives and GTM leads can approve in minutes.",
    stallsTitle: "What gets in the way for B2B teams.",
    stalls: [
      {
        title: "Subject-matter experts don't have hours to draft",
        description:
          "Product and sales leaders know the market best, yet blank-page writing stalls between sprints and customer calls.",
      },
      {
        title: "Ghostwritten copy drifts from product reality",
        description:
          "Generic marketing templates invent claims or flatten technical nuance, hurting credibility with sophisticated buyers.",
      },
      {
        title: "Approval and visual formatting create bottlenecks",
        description:
          "Coordinating copy, carousel slides, and sign-off across busy stakeholders breaks weekly publishing cadence.",
      },
    ],
    stepsTitle: "From team research to approved LinkedIn schedule.",
    steps: [
      {
        title: "Attach research and your team's point of view",
        description:
          "Drop in a changelog, call memo, or article plus two sentences on the angle you want to take.",
      },
      {
        title: "Generate citation-backed posts and visuals",
        description:
          "Produce text posts, multi-slide carousels, and infographics with every claim tied back to your source.",
      },
      {
        title: "Review, approve, and queue via official API",
        description:
          "Sign off explicitly before anything enters the weekly schedule—no scraping or risky automation.",
      },
    ],
    faqTitle: "Common questions from B2B teams.",
    faqs: [
      {
        question: "How do we verify claims before publishing?",
        answer:
          "Every draft highlights which statements come from your attached sources versus your team's point of view so reviewers can verify in seconds.",
      },
      {
        question: "Can we self-host DraftLedger for our internal GTM team?",
        answer:
          "Yes. DraftLedger is MIT-licensed open source by Ashwit Raj—deploy it internally with your own OpenAI, Anthropic, or Gemini key and your company's LinkedIn app.",
      },
    ],
    alsoTitle: "B2B teams",
    alsoSubtitle: "Inbound pipeline & buyer trust",
    footerCtaTitle: "Turn internal expertise into credible buyer demand.",
    footerCtaSubtitle:
      "Self-host or run DraftLedger directly to review every claim before it schedules.",
    defaultTake:
      "Enterprise buyers read your team's posts months before they fill out a demo form. Shipping one sharp teardown from real customer feedback builds more pipeline than ten generic announcements.",
  },
  agencies: {
    slug: "agencies",
    navLabel: "Agencies",
    kicker: "DraftLedger for agencies · Open Source (MIT)",
    metaTitle: "Open-Source LinkedIn Content Studio for Agencies · DraftLedger",
    metaDescription:
      "Scale client authority on LinkedIn with source-grounded posts, carousels, infographics, and explicit approval queues.",
    heroTitleStart: "Consistent client authority.",
    heroTitleAccent: "Without losing their voice.",
    heroSubtitle:
      "Turn client voice notes, Loom transcripts, and industry links into approval-ready LinkedIn posts, carousels, and infographics—keeping every claim traceable to the client's own material.",
    stallsTitle: "What gets in the way for agencies.",
    stalls: [
      {
        title: "Every client sounds identical when rushed",
        description:
          "Managing multiple accounts pushes writers toward generic hooks unless drafts anchor directly to client source material.",
      },
      {
        title: "Design bottlenecks delay approvals",
        description:
          "Turning a strong written take into an on-brand carousel or infographic eats margin and slows down client sign-off.",
      },
      {
        title: "Clients won't risk their LinkedIn accounts",
        description:
          "Cookie-scraping bots and unapproved auto-posting break trust immediately. Clients expect official OAuth and explicit approval.",
      },
    ],
    stepsTitle: "From client note to approved weekly queue.",
    steps: [
      {
        title: "Capture the client's raw take and source",
        description:
          "Drop in a call snippet, memo, or article alongside the client's two-sentence opinion.",
      },
      {
        title: "Generate posts, carousels, and infographics",
        description:
          "Draft all three LinkedIn formats in one workspace with inline source grounding.",
      },
      {
        title: "Send for approval and schedule safely",
        description:
          "Nothing publishes without explicit approval, then queues cleanly through LinkedIn's official API.",
      },
    ],
    faqTitle: "Common questions from agencies.",
    faqs: [
      {
        question: "Can we preserve distinct client voices?",
        answer:
          "Yes. Configure voice rules and paste sample posts in the Voice Profile drawer so drafts mirror the client's cadence and vocabulary.",
      },
      {
        question: "Can carousels and infographics be exported?",
        answer:
          "Yes. Export multi-slide carousels as LinkedIn-ready PDFs and download crisp high-DPI PNG or SVG infographics directly from the Studio.",
      },
    ],
    alsoTitle: "Agencies",
    alsoSubtitle: "Consistent client authority",
    footerCtaTitle: "Deliver source-grounded client authority every week.",
    footerCtaSubtitle:
      "Open source and customizable—adapt DraftLedger for any client workflow.",
    defaultTake:
      "Clients hire agencies for sharp positioning, not filler volume. One carousel anchored to an actual client case study outperforms a month of recycled templates.",
  },
  professionals: {
    slug: "professionals",
    navLabel: "Professionals & creators",
    kicker: "DraftLedger for professionals & creators · Open Source (MIT)",
    metaTitle: "Open-Source LinkedIn Content Studio for Creators · DraftLedger",
    metaDescription:
      "Build a recognizable LinkedIn presence from what you actually read, build, and believe—with zero generic AI filler.",
    heroTitleStart: "Share what you actually notice.",
    heroTitleAccent: "Not recycled LinkedIn tropes.",
    heroSubtitle:
      "You already read sharp articles, take notes, and spot patterns at work. DraftLedger turns a link or quick note plus your two-sentence take into crisp posts, PDF carousels, and infographics—completely free and open source.",
    stallsTitle: "What gets in the way for professionals & creators.",
    stalls: [
      {
        title: "Good ideas die in your notes app",
        description:
          "You capture sharp observations during the week, then never find the time to shape them into publishable posts.",
      },
      {
        title: "AI tools make you sound robotic",
        description:
          "One-click generators strip away nuance and invent clichés you would never say out loud.",
      },
      {
        title: "Visual posts take hours in slide tools",
        description:
          "Formatting carousels and infographics manually keeps you from shipping visual breakdowns consistently.",
      },
    ],
    stepsTitle: "From rough notes to scheduled LinkedIn week.",
    steps: [
      {
        title: "Drop a link or note + your take",
        description:
          "Pair any reading or work note with two honest sentences about what stood out to you.",
      },
      {
        title: "Shape posts, carousels, and infographics",
        description:
          "Edit the text, slides, and visual diagram while inspecting exact source citations.",
      },
      {
        title: "Approve and queue the week",
        description:
          "Approve only what you stand behind and schedule via LinkedIn's official sign-in.",
      },
    ],
    faqTitle: "Common questions from professionals & creators.",
    faqs: [
      {
        question: "Will DraftLedger invent facts or stats?",
        answer:
          "No. The grounding inspector maps every factual claim directly to your attached sources or marks it clearly as your own point of view.",
      },
      {
        question: "Do I stay in full control of publishing?",
        answer:
          "Always. Every draft sits in 'Waiting for your approval' until you click Approve and schedule it.",
      },
    ],
    alsoTitle: "Professionals & creators",
    alsoSubtitle: "Personal brand & inbound leads",
    footerCtaTitle: "Turn what you read and build into compounding reach.",
    footerCtaSubtitle:
      "Start with your real take, verify every claim, and own your publishing workflow.",
    defaultTake:
      "The notes you already write for yourself are better than 95% of LinkedIn content. The only missing piece is turning them into structured posts and visuals without losing your phrasing.",
  },
};

export const PERSONA_LIST: PersonaPageData[] = [
  PERSONAS.founders,
  PERSONAS["b2b-teams"],
  PERSONAS.agencies,
  PERSONAS.professionals,
];
