export const site = {
  name: "KNR Platforms",
  tagline: "Apps and platforms, for our clients and for everyone.",
  description:
    "KNR Platforms designs, builds and runs software: our own AI-powered platforms open to the public, and custom apps and platforms built for our clients.",
  // TODO: check this contact address exists before going live.
  email: "contact@knrplatforms.com",
  url: "https://knrplatforms.com",
};

export const nav = [
  { label: "Platforms", href: "/#products" },
  { label: "Kairen", href: "/#kairen" },
  { label: "Games", href: "/#couac-street" },
  { label: "Custom apps", href: "/#services" },
  { label: "Process", href: "/#process" },
  { label: "FAQ", href: "/#faq" },
];

export type Product = {
  id: "lumarcs" | "veyra" | "kairen" | "fliplab";
  name: string;
  category: string;
  headline: string;
  description: string;
  bullets: string[];
  coreIdea: string;
  accent: string;
  accent2: string;
};

export const products: Product[] = [
  {
    id: "lumarcs",
    name: "Lumarcs",
    category: "Enterprise Architecture Visualization",
    headline: "Make enterprise architecture understandable to everyone.",
    description:
      "A platform for enterprise architects, IT leaders and transformation teams. Lumarcs replaces static, highly technical diagrams with a dynamic, business-oriented view of how applications, processes, systems and data interact.",
    bullets: [
      "Interactive blueprints built from the diagrams you already have",
      "Business journeys, data flows and integrations in one view",
      "Clear for executives, precise for architects",
    ],
    coreIdea: "Make enterprise architecture understandable to everyone.",
    accent: "#2F8BFF",
    accent2: "#7A6CC0",
  },
  {
    id: "veyra",
    name: "Veyra",
    category: "AI-Powered Video Production",
    headline: "Simplify professional video creation through AI and collaboration.",
    description:
      "An AI-powered platform to create, review and edit corporate videos. Product launches, strategic updates, program presentations, internal communications and corporate storytelling, all in one structured workflow.",
    bullets: [
      "AI-assisted motion and footage editing",
      "Remarks pinned to the exact timecode",
      "Versions, brand kits and one-click export",
    ],
    coreIdea: "Simplify professional video creation through AI and collaboration.",
    accent: "#F2A64A",
    accent2: "#FF7A59",
  },
  {
    id: "kairen",
    name: "Kairen",
    category: "AI Engineering Control Center",
    headline: "Build software through coordinated teams of specialized AI agents.",
    description:
      "An AI engineering control center that lets one person run a team of AI agents across several software projects. Each request becomes a mission that is refined, implemented, validated, merged and released.",
    bullets: [
      "Specialized agents, each with its own model, instructions and skills",
      "Missions, merge queue, releases and costs in one place",
      "From idea to shipped product, with you in control",
    ],
    coreIdea: "Build software through coordinated teams of specialized AI agents.",
    accent: "#7C5CFF",
    accent2: "#2F8BFF",
  },
  {
    id: "fliplab",
    name: "FlipLab",
    category: "Collaborative Innovation & Decision-Making",
    headline: "Turn collective thinking into meaningful decisions.",
    description:
      "An interactive platform for brainstorming, collaboration and decision-making. A collection of exercises inspired by UX methodologies, design thinking and innovation workshops, with live participation, voting and prioritization.",
    bullets: [
      "Interactive, facilitated exercises",
      "Live participation, voting and prioritization",
      "Workshops that end with actionable decisions",
    ],
    coreIdea: "Turn collective thinking into meaningful decisions.",
    accent: "#3DDC97",
    accent2: "#2F8BFF",
  },
];

/** The Kairen section: its public code and the screens of its demo, which shows invented apps. */
export const kairenShowcase = {
  repository: "https://github.com/kraekar-code/kairen-os",
  setupGuide: "https://github.com/kraekar-code/kairen-os/blob/main/docs/getting-started.md",
  lead: "Say what you want built: a SaaS, a mobile app, an API, a website. AI agents write the spec, the code and the tests, then review and merge, on all your projects at once. The code is public, and you run it on your own accounts.",
  /** The film, made twice: wide, and tall for phones. The dialogue is written on the picture. */
  film: {
    label: "Kairen in 45 seconds: an idea for a booking app, told to Veqi, becomes a plan. You set up your agents, three missions move forward in parallel, QA tries the app, and it goes online.",
    wide: { src: "/kairen/film-landscape.mp4", poster: "/kairen/film-landscape.webp" },
    tall: { src: "/kairen/film-portrait.mp4", poster: "/kairen/film-portrait.webp" },
  },
  main: {
    src: "/kairen/dashboard.webp",
    width: 1800,
    height: 1125,
    alt: "The Kairen dashboard: four projects, thirteen missions running, the branches of each project and the AI cost of the week.",
  },
  screens: [
    {
      title: "Autopilot, or step by step",
      text: "Choose for each mission: approve every step, build it yourself in Claude Code, or let the agents take it all the way.",
      src: "/kairen/mission.webp",
      width: 1800,
      height: 1125,
      alt: "A mission on autopilot: the specification is done and the developer agent is adding Stripe subscriptions.",
    },
    {
      title: "You keep the decisions",
      text: "Merging, releasing, choosing between two options: Kairen stops and asks when it is your call.",
      src: "/kairen/decisions.webp",
      width: 1800,
      height: 1125,
      alt: "A project's overview: a pull request waits for the owner's approval, and the next release is ready.",
    },
    {
      title: "Or just talk to Veqi",
      text: "The voice assistant knows every project and drafts the next mission while you speak.",
      src: "/kairen/veqi.webp",
      width: 1800,
      height: 1125,
      alt: "A spoken conversation with Veqi, which proposes a mission.",
    },
    {
      title: "A full team of agents",
      text: "Product owner, designer, developer, QA, reviewer: each role is an agent. You choose its model, write its instructions and give it skills.",
      src: "/kairen/agents.webp",
      width: 1800,
      height: 1248,
      alt: "The team of agents, with each one's role, model and current work.",
    },
    {
      title: "Agents that learn from mistakes",
      text: "When the same defect keeps coming back, Kairen writes the skill that would have avoided it. You decide whether the agent gets it, then see if it helps.",
      src: "/kairen/agent.webp",
      width: 1800,
      height: 1125,
      alt: "The developer agent's page: a skill suggested from three missions sent back for the same defect, and the skills it already follows, each with its effect.",
    },
    {
      title: "QA opens the app and tries it",
      text: "Turn it on for a project, and QA starts the app, goes through the acceptance criteria in a browser and brings back pictures.",
      src: "/kairen/qa.webp",
      width: 1800,
      height: 1125,
      alt: "QA's verdict on a mission: three acceptance criteria hold, with three pictures of the booking app it opened.",
    },
  ],
  facts: [
    { title: "Your accounts, your code", text: "Kairen works in your own GitHub repositories." },
    { title: "Your Claude plan or any API key", text: "Claude, OpenAI or open models: you choose what the agents run on." },
    { title: "Free for noncommercial use", text: "Using it for a business needs a commercial license: write to us." },
  ],
};

/** The Couac Street section: a serious game and real screens of it. */
export const couacStreetShowcase = {
  play: "https://couacstreet.com/?lang=en",
  lead: "We make board games too. In Couac Street, the pond is on the TV and everyone plays in secret on their phone. You buy shares in the windmill, the bakery and the ice cream stand, prices climb, prices crash, and the richest duck wins. Along the way, you learn what a share, a dividend, an index fund and a crash are.",
  main: {
    src: "/couac-street/board.webp",
    width: 1920,
    height: 1080,
    alt: "The Couac Street board on the TV: three shops around a pond with their share prices, four ducks choosing what to buy, and the fortune of each player.",
  },
  phones: {
    title: "The TV is the board, the phone is your hand",
    text: "Buy shares, open a secret letter, collect your eggs. What you tell the others about it is up to you.",
    src: "/couac-street/phones.webp",
    width: 1860,
    height: 768,
    alt: "Four phone screens: buying shares, a secret letter about burnt bread, the egg harvest, and a solo game against computer rivals.",
  },
  screens: [
    {
      title: "The fox is a market crash",
      text: "Every price plunges. Stay, or sell everything and fly away? Everyone votes in secret.",
      src: "/couac-street/fox.webp",
      width: 1440,
      height: 810,
      alt: "A fox on the jetty in autumn, and four worried ducks who must stay or fly away.",
    },
    {
      title: "A company goes public",
      text: "Each player reads one envelope out of three, then decides how much to stake.",
      src: "/couac-street/listing.webp",
      width: 1440,
      height: 810,
      alt: "The Battery Rooster goes public at 100 Couacs a share, with three sealed envelopes.",
    },
    {
      title: "Granny is the index fund",
      text: "She buys a little of everything, never sells, and is very hard to beat.",
      src: "/couac-street/ending.webp",
      width: 1440,
      height: 810,
      alt: "The end of a game: the winner beats Granny Mallard by 190 Couacs, with everyone's fortune year after year.",
    },
  ],
  facts: [
    { title: "Together or alone", text: "2 to 4 players, or solo against the computer. Ages 10 and up, 10 to 45 minutes, in English and French." },
    { title: "Nothing to install", text: "Open couacstreet.com on the TV or on your phone, and play." },
    { title: "A game for your own subject", text: "Training, onboarding, awareness: we design and build serious games for clients. Write to us." },
  ],
};

/** What we build for clients, beyond our own products. */
export const platformServices = {
  title: "Apps and platforms built for you",
  intro:
    "The same team that builds our own platforms builds yours, from the first prototype to the product in production.",
  items: [
    "Web and mobile applications",
    "SaaS platforms and client portals",
    "AI features, agents and business automation",
    "Integration with your existing systems",
    "Serious games and digital board games",
    "Product design and functional analysis",
    "Hosting, maintenance and evolution",
  ],
};

export const platformSteps = [
  { n: "01", title: "Understand", text: "We start from the real need: who uses the app, what they must get done, and the outcome that matters." },
  { n: "02", title: "Design", text: "Functional design, architecture and interface come together early, so what gets built is usable and clear." },
  { n: "03", title: "Build", text: "Software, automation and AI, delivered with the rigor of enterprise programs and the pace of a small team." },
  { n: "04", title: "Run", text: "We ship, host and improve the product with you, release after release." },
];

export const platformFaqs = [
  {
    q: "Can we use your platforms without a project with you?",
    a: "Yes. Lumarcs, Veyra, Kairen and FlipLab are standalone products, open to businesses and individuals.",
  },
  {
    q: "Can I use Kairen's code?",
    a: "Yes. The code is public on GitHub, and free for any noncommercial purpose: personal projects, study, research, charities and schools. To use it for a business or sell a service based on it, write to us for a commercial license.",
  },
  {
    q: "Do you make games too?",
    a: "Yes. Couac Street, our board game about investing, is played on a TV and phones, or solo, at couacstreet.com. We also design serious games for clients, to teach a subject by playing.",
  },
  {
    q: "Do you build apps for clients?",
    a: "Yes. We design and build web and mobile apps, SaaS platforms and client portals, with AI where it helps, and we can host and maintain them after launch.",
  },
  {
    q: "How does AI fit into what you build?",
    a: "AI is at the core of our platforms: Kairen orchestrates teams of specialized AI agents to build software, Veyra uses AI to edit and review videos. In client projects we add AI features and automation where they save real time.",
  },
  {
    q: "How do we start?",
    a: "Send us a short description of your project. We reply with a point of view and, if it makes sense, a first step: a workshop, a prototype or a product trial.",
  },
];

export const marquee = [
  "Web & Mobile Apps",
  "SaaS Platforms",
  "Artificial Intelligence",
  "AI Agents",
  "Business Automation",
  "Client Portals",
  "Enterprise Architecture",
  "Product Design",
  "Serious Games",
];

export const vision = {
  text: "Our vision is to create technology that makes everyday professional life easier. Software that does one job well, with AI doing the heavy lifting and people staying in control.",
  motto: "Technology. Creativity. Purpose.",
};
