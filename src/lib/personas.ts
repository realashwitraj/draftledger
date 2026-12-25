import type { PersonaSlug } from "./types";

export interface PersonaPageData {
  slug: PersonaSlug;
  navLabel: string;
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
  footerCtaTitle: string;
  footerCtaSubtitle: string;
  defaultTake: string;
}

export const PERSONAS: Record<PersonaSlug, PersonaPageData> = {
  founders: {
    slug: "founders",
    navLabel: "Founders & consultants",
    metaTitle: "LinkedIn content studio for founders and consultants · DraftLedger",
    metaDescription:
      "One LinkedIn studio for founders and consultants. Write posts, carousels and infographics, review every line, then schedule and publish. Free and open source.",
    heroTitleStart: "Stay visible to buyers every week.",
    heroTitleAccent: "Without staring at a blank page.",
    heroSubtitle:
      "DraftLedger writes your posts, carousels and infographics from your own take, helps you check every line, then schedules and publishes them to LinkedIn. One studio instead of four tools.",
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
          "Writing the post is only half the job. Turning an insight into a clean carousel or infographic usually stalls in design tools.",
      },
    ],
    stepsTitle: "From first idea to published post.",
    steps: [
      {
        title: "Start with your take, not a blank cursor",
        description:
          "Type a topic and two sentences on what you actually think. Add a link, note or file if you have one.",
      },
      {
        title: "Get on-voice posts, carousels, and infographics",
        description:
          "You get all three at once, built on your framing and any sources you add, ready to edit line by line.",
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
          "Drafts start from your own two sentences and follow your voice rules. A built-in check points out stock AI phrases, and nothing publishes until you have reviewed and approved it.",
      },
      {
        question: "Is DraftLedger really free and open source?",
        answer:
          "Yes. It was made by Ashwit Raj and is MIT licensed. Use the live Studio, run your own copy, bring your own AI and LinkedIn keys, or draft with the built-in writer that needs no key.",
      },
    ],
    alsoTitle: "Founders & consultants",
    footerCtaTitle: "One studio for your whole LinkedIn week.",
    footerCtaSubtitle:
      "Write, review, schedule and publish in one sitting. Free in your browser, or run your own copy.",
    defaultTake:
      "Buyers don't book a call because you posted five times this week. They book because one post named the exact mess they're dealing with. Grounding every post in real client delivery beats chasing vanity impressions.",
  },
  "b2b-teams": {
    slug: "b2b-teams",
    navLabel: "B2B teams",
    metaTitle: "LinkedIn content studio for B2B teams · DraftLedger",
    metaDescription:
      "One LinkedIn studio for B2B teams. Draft from shared research, review every claim, approve, then schedule and publish from one place. Free and open source.",
    heroTitleStart: "Build buyer trust before the demo.",
    heroTitleAccent: "With insights grounded in real work.",
    heroSubtitle:
      "Draft posts from your team's research and opinions, check each claim against its source, and publish to LinkedIn from one studio, with approval before anything goes out.",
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
    stepsTitle: "From team research to published post.",
    steps: [
      {
        title: "Start with your team's point of view",
        description:
          "Write two sentences on the angle you want. Add a changelog, call memo or article if it helps.",
      },
      {
        title: "Generate the post and its visuals together",
        description:
          "Get a post, a carousel and an infographic at once, with sourced claims linked to where they came from.",
      },
      {
        title: "Review, approve, and queue via official API",
        description:
          "Sign off before anything enters the weekly schedule. No scraping and no risky automation.",
      },
    ],
    faqTitle: "Common questions from B2B teams.",
    faqs: [
      {
        question: "How do we verify claims before publishing?",
        answer:
          "Every draft highlights which statements come from your attached sources versus your team's point of view so reviewers know exactly what to check.",
      },
      {
        question: "Can we self-host DraftLedger for our internal GTM team?",
        answer:
          "Yes. DraftLedger is MIT licensed, so you can run it internally with your own OpenAI, Anthropic or Gemini key and your company's LinkedIn app.",
      },
    ],
    alsoTitle: "B2B teams",
    footerCtaTitle: "One studio for your team's posts.",
    footerCtaSubtitle:
      "Draft, check, approve and publish from one place. Free in your browser, or on your own server.",
    defaultTake:
      "Enterprise buyers read your team's posts months before they fill out a demo form. Shipping one sharp teardown from real customer feedback builds more pipeline than ten generic announcements.",
  },
  agencies: {
    slug: "agencies",
    navLabel: "Agencies",
    metaTitle: "LinkedIn content studio for agencies · DraftLedger",
    metaDescription:
      "One LinkedIn studio for agencies. Write client posts in the client's own voice, review every line, then schedule, publish or export them. Free and open source.",
    heroTitleStart: "Consistent client authority.",
    heroTitleAccent: "Without losing their voice.",
    heroSubtitle:
      "Write and review client posts in one studio, in the client's own voice and backed by the client's own material. Then schedule and publish them, or export them for sign-off.",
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
    stepsTitle: "From client note to published post.",
    steps: [
      {
        title: "Capture the client's take",
        description:
          "Write down the client's opinion in two sentences. Add a call snippet, memo or article if there is one.",
      },
      {
        title: "Generate posts, carousels, and infographics",
        description:
          "Draft all three LinkedIn formats in one workspace with inline source grounding.",
      },
      {
        title: "Approve, then schedule safely",
        description:
          "Nothing publishes without explicit approval. After that, it goes out through LinkedIn's official API.",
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
    footerCtaTitle: "Client posts, start to finish.",
    footerCtaSubtitle:
      "Write, review, schedule and publish from one studio. Free, open source and yours to adapt.",
    defaultTake:
      "Clients hire agencies for sharp positioning, not filler volume. One carousel anchored to an actual client case study outperforms a month of recycled templates.",
  },
  professionals: {
    slug: "professionals",
    navLabel: "Professionals & creators",
    metaTitle: "LinkedIn content studio for professionals and creators · DraftLedger",
    metaDescription:
      "One LinkedIn studio for professionals and creators. Write, review, schedule and publish posts, carousels and infographics. Free and open source.",
    heroTitleStart: "Share what you actually notice.",
    heroTitleAccent: "Not recycled LinkedIn tropes.",
    heroSubtitle:
      "Turn what you notice into posts, carousels and infographics, check every line, and publish to LinkedIn without ever leaving the studio.",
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
    stepsTitle: "From rough note to published post.",
    steps: [
      {
        title: "Start with what you noticed",
        description:
          "Two honest sentences are enough. Add a link or a work note if you like.",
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
          "Every factual claim is checked against your sources. Anything without a source is flagged, so you can fix it or cut it before it goes out.",
      },
      {
        question: "Do I stay in full control of publishing?",
        answer:
          "Always. Every draft sits in 'Waiting for your approval' until you click Approve and schedule it.",
      },
    ],
    alsoTitle: "Professionals & creators",
    footerCtaTitle: "One place to write, check and post.",
    footerCtaSubtitle:
      "Start with your own take and publish without switching tools. Free in your browser, or run your own copy.",
    defaultTake:
      "The notes you already write for yourself are better than most LinkedIn content. The only missing piece is turning them into structured posts and visuals without losing your phrasing.",
  },
};

export const PERSONA_LIST: PersonaPageData[] = [
  PERSONAS.founders,
  PERSONAS["b2b-teams"],
  PERSONAS.agencies,
  PERSONAS.professionals,
];
