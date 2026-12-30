export const site = {
  name: "KNR Platforms",
  tagline: "Custom AI platforms, websites, native apps and serious games.",
  description:
    "KNR Platforms builds custom AI platforms, websites, native apps and serious games: our own products, and software made to measure for companies large and small.",
  // The company that runs KNR Platforms. App stores check that the site names it.
  legalName: "KNR Consulting LLC",
  email: "contact@knr-consulting-us.com",
  url: "https://knrplatforms.com",
};

export const nav = [
  { label: "Platforms", href: "/#products" },
  { label: "Kairen", href: "/#kairen" },
  { label: "Mac app", href: "/#pulse" },
  { label: "Games", href: "/#couac-street" },
  { label: "For clients", href: "/#services" },
  { label: "FAQ", href: "/#faq" },
];

/** What we make, each with a real product as the proof. Shown at the top of the home page. */
export const offers = [
  {
    id: "platforms",
    title: "AI platforms",
    text: "Business platforms with AI at work inside, built around the way your teams do their job.",
    example: "Veyra, our video platform",
    href: "/#products",
    src: "/products/veyra.webp",
    width: 2000,
    height: 1250,
    alt: "Veyra: a corporate video in review, its scenes, and the team's remarks pinned to the timecode.",
  },
  {
    id: "native",
    title: "Native apps",
    text: "Apps made for the machine they run on, when a web page is not enough.",
    example: "Pulse, our macOS app",
    href: "/#pulse",
    src: "/pulse/dashboard.webp",
    width: 1432,
    height: 797,
    alt: "Pulse on macOS: gauges for the processor, graphics, memory and disk of a Mac in good shape.",
  },
  {
    id: "games",
    title: "Serious games",
    text: "Games that teach a subject by playing it, on a TV, a phone or a tablet.",
    example: "Couac Street, our board game",
    href: "/#couac-street",
    src: "/couac-street/board.webp",
    width: 1920,
    height: 1080,
    alt: "The Couac Street board: three shops around a pond with their share prices, and four ducks choosing what to buy.",
  },
  {
    id: "websites",
    title: "Websites",
    text: "Fast, carefully designed sites that say clearly what you do.",
    example: "The site you are reading",
    href: "/#services",
    src: "/offer/website.webp",
    width: 2000,
    height: 1250,
    alt: "The KNR Platforms website: its headline and the way to start a project.",
  },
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
  shot: { src: string; width: number; height: number; alt: string };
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
    shot: { src: "/products/lumarcs.webp", width: 2000, height: 1250, alt: "A Lumarcs blueprint: product data feeding an online store, an iPad app and a client care center." },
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
    shot: { src: "/products/veyra.webp", width: 2000, height: 1250, alt: "Veyra: a corporate video in review, with its scenes and the team's remarks." },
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
    shot: { src: "/kairen/mission.webp", width: 1800, height: 1125, alt: "A Kairen mission on autopilot, with the developer agent at work." },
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
    shot: { src: "/products/fliplab.webp", width: 2000, height: 1250, alt: "FlipLab on the big screen: five bad ideas from the room, each turned into a principle worth building." },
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

/** The Pulse section: our native macOS app. Its interface is in French. */
export const pulseShowcase = {
  lead: "Pulse is a native macOS app, written in SwiftUI. It watches the processor, memory, disk and temperature of a Mac, says in plain words what slows it down, and frees memory before a game.",
  main: {
    src: "/pulse/dashboard.webp",
    width: 1432,
    height: 797,
    alt: "The Pulse overview: a health score of 90, gauges for the processor, graphics, memory and disk, and the load of each core.",
  },
  screens: [
    {
      title: "What starts on its own",
      text: "The services your apps install, which ones you can turn off, and why. Nothing is deleted.",
      src: "/pulse/startup.webp",
      width: 1960,
      height: 1019,
      alt: "Startup: 14 services that start on their own, and the ones Pulse recommends turning off.",
    },
    {
      title: "Game Mode",
      text: "It closes the apps you ticked and pauses background services, to give their memory back to the game.",
      src: "/pulse/gaming.webp",
      width: 1960,
      height: 1019,
      alt: "Game Mode: open apps and background services with a checkbox each, and 2.58 GB of memory to get back.",
    },
    {
      title: "Storage you can read",
      text: "What fills the disk, folder by folder, and the largest files with the last time they were opened.",
      src: "/pulse/disk.webp",
      width: 1960,
      height: 1019,
      alt: "Storage: the size of each category, then the largest apps with the last time they were opened.",
    },
  ],
  facts: [
    { title: "Native, not a web page", text: "SwiftUI on Apple Silicon, macOS 14 and later, with a panel in the menu bar." },
    { title: "It warns you in time", text: "Memory under pressure, a runaway app, overheating or a full disk: Pulse sends a notification." },
    { title: "An app for your own teams", text: "We build native apps for clients too. Write to us." },
  ],
};

/** The MyLoria section: the family race we are building. Its interface is in French, like the curriculum it follows. */
export const myloriaShowcase = {
  lead: "Our next game is a bike race around France for the whole family, on the TV. A fox, a wolf, a rabbit and a bear ride from Brest to Paris, and only the right answers move them forward: history, geography, French and maths, each at their own school level.",
  film: {
    src: "/myloria/film.mp4",
    poster: "/myloria/film.webp",
    label: "The end of a race in MyLoria: a fox and a wolf sprint through Paris at dusk, and the wolf wins by a wheel.",
  },
  screens: [
    {
      title: "All of France, in 3D",
      text: "Thirty-five squares, eight cities and a mountain pass, from Brest to Paris.",
      src: "/myloria/france.webp",
      width: 1920,
      height: 1080,
      alt: "France seen from above in low-poly 3D, with the road and its cities: Brest, Nantes, Bordeaux, Avignon, Grenoble, Strasbourg and Paris.",
    },
    {
      title: "Choose your effort",
      text: "The harder the question, the further you ride. Miss it, and you stay where you are.",
      src: "/myloria/climb.webp",
      width: 1920,
      height: 1080,
      alt: "The fox takes the lead in the climb while animals cheer along the road.",
    },
    {
      title: "A challenge for everyone",
      text: "How tall is Strasbourg Cathedral? The closest guess wins the region's jersey.",
      src: "/myloria/challenge.webp",
      width: 1920,
      height: 1080,
      alt: "Strasbourg Cathedral with a measuring pole and the guess of each player.",
    },
  ],
  facts: [
    { title: "In progress", text: "This is a first demonstration of the race. It is not open to the public yet." },
    { title: "One TV, a phone each", text: "Everyone answers their own questions on their phone, then watches the race together." },
    { title: "Studying pays off", text: "Work done during the week earns bonuses for the race." },
  ],
};

/** What we build for clients, beyond our own products. */
export const platformServices = {
  title: "Apps and platforms built for you",
  intro:
    "Large company or small business: the team behind our own products builds yours, from the first prototype to the product in production.",
  items: [
    "Custom AI platforms, agents and business automation",
    "Web applications, SaaS platforms and client portals",
    "Websites",
    "Native apps for Mac and mobile",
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
    a: "Yes. Couac Street, our board game about investing, is played on a TV and phones, or solo, at couacstreet.com. MyLoria, a family bike race around France where right answers move you forward, is in progress. We also design serious games for clients, to teach a subject by playing.",
  },
  {
    q: "Do you build apps for clients?",
    a: "Yes, for large companies and small ones. We design and build custom AI platforms, websites, web and native apps, and serious games, and we can host and maintain them after launch.",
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
  "Custom AI Platforms",
  "Websites",
  "Native Apps",
  "SaaS Platforms",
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
