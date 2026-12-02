// All copy for the site lives here. Scenes and pages read from this file; no text is hard-coded
// in SVG or components. Every value marked TODO is sample content to replace.
//
// Titles may mark ONE word as italic with *asterisks*.

import type { SiteContent } from './types';

export const site: SiteContent = {
  name: 'Amal Raj',
  tagline: 'I start with a real problem and build the whole product.',
  description:
    'Amal Raj is a final-year IT student in Chennai who builds complete products, from backend to interface, across full-stack, knowledge graphs, Web3 and AI agents.',

  hello: {
    label: 'Chapter I',
    greeting: "Hi, I'm {name}.",
    scrollHint: 'scroll to walk ↓',
  },

  about: {
    label: 'Chapter II',
    title: 'A place to *sit*.',
    paragraphs: [
      "I'm a final-year Information Technology student in Chennai. I like starting with a real problem and building the complete product around it, from the backend to the interface, and I pick up unfamiliar fields quickly: my work spans full-stack development, knowledge graphs, Web3 and published machine learning research.",
      "Right now I'm learning agentic workflows, LLMs and inference engineering, with the aim of building useful products for small businesses. Away from the keyboard I take part in hackathons, help run college events, and chair Pawsitivity, an animal-welfare initiative of the Rotaract Club.",
    ],
    currently: [
      'learning agentic workflows and inference engineering',
      'designing an agent-native operating system',
      'in the final year of my B.Tech',
    ],
    marginNote: { text: 'IEEE Xplore, 2026', anchor: 'published machine learning research' },
    bookSpreads: [
      { caption: 'explore', art: 'spread-camera' },
      { caption: 'give it a try', art: 'spread-path' },
      { caption: 'enjoy', art: 'spread-cup' },
    ],
  },

  experienceSection: {
    label: 'Chapter III',
    title: 'One *step* at a time.', // TODO
    skillsTitle: 'What *grew* along the way.', // TODO
  },

  // Oldest first: index 0 is the bottom landing of the staircase.
  experience: [
    {
      role: 'Software Development Engineer Intern',
      org: 'Bluestock Fintech',
      start: '2025-07',
      end: '2025-08',
      lines: [
        'Built a full-stack IPO tracking application with React, Node.js, Express and PostgreSQL.',
        'Designed the REST APIs behind it.',
      ],
      object: 'laptop',
    },
    {
      role: 'Virtual Intern',
      org: 'Infosys Springboard 6.0',
      start: '2025-09',
      end: '2025-11',
      lines: [
        'Developed WasteZero, a smart waste pickup and recycling platform, in a team-based internship assignment.',
      ],
      object: 'plant',
    },
    {
      role: 'Full Stack Developer Intern',
      org: 'Ontographica',
      start: '2026-06',
      end: '2026-10',
      lines: [
        'Worked on the knowledge graph and reasoning layer of OntoCompass, an auditable alternative to RAG.',
        'Built graph features where every fact traces to its evidence, with no LLM in the reasoning loop.',
      ],
      object: 'books',
    },
  ],

  skillGroups: {
    languages: 'languages',
    frameworks: 'web & backend',
    ai: 'ai / ml',
    tools: 'tools',
  },

  // since = index into experience where you started using it; -1 = before any role.
  skills: [
    { name: 'Python', group: 'languages', since: -1 },
    { name: 'Java', group: 'languages', since: -1 },
    { name: 'C', group: 'languages', since: -1 },
    { name: 'JavaScript', group: 'languages', since: -1 },
    { name: 'SQL', group: 'languages', since: 0 },
    { name: 'React', group: 'frameworks', since: 0 },
    { name: 'Node.js', group: 'frameworks', since: 0 },
    { name: 'Express', group: 'frameworks', since: 0 },
    { name: 'REST APIs', group: 'frameworks', since: 0 },
    { name: 'PostgreSQL', group: 'frameworks', since: 0 },
    { name: 'XGBoost', group: 'ai', since: 1 },
    { name: 'SHAP', group: 'ai', since: 1 },
    { name: 'Knowledge graphs', group: 'ai', since: 2 },
    { name: 'LLM agents', group: 'ai', since: 2 },
    { name: 'MCP', group: 'ai', since: 2 },
    { name: 'Git', group: 'tools', since: -1 },
    { name: 'Figma', group: 'tools', since: -1 },
    { name: 'Canva', group: 'tools', since: -1 },
    { name: 'Docker', group: 'tools', since: 1 },
  ],

  projectsSection: {
    label: 'Chapter IV',
    title: 'Things I *made*.',
    filters: ['all', 'web3', 'agents', 'security'],
  },

  projects: [
    {
      slug: 'the-pit',
      no: 1,
      title: 'The Pit',
      line: 'An on-chain proving ground where AI trading agents compete under rules they cannot cheat.',
      tags: ['web3', 'agents'],
      image: 'the-pit.webp',
      alt: 'The Pit landing page: pixel lettering reading "The Pit. Prove it." over a dotted grid.',
      featured: true,
    },
    {
      slug: 'auraguard',
      no: 2,
      title: 'AuraGuard',
      line: 'An AI security layer for Web3: contract risk analysis and mempool threat detection.',
      tags: ['web3', 'security'],
      image: 'auraguard.webp',
      alt: 'The AuraGuard portfolio tracker with value, change, asset and risk cards above a token table.',
      featured: true,
    },
    {
      slug: 'torii',
      no: 3,
      title: 'Torii',
      line: 'No market call stands on fewer than two pillars. Pull one out and see.',
      tags: ['agents'],
      image: 'torii.webp',
      alt: 'The Torii home page: a red gate reading "ETH: leans long" standing on six pillars.',
      featured: true,
    },
  ],

  contact: {
    label: 'Chapter V',
    title: 'Write to *me*.',
    email: 'iamamalraj21@gmail.com',
    links: [
      { label: 'GitHub', href: 'https://github.com/AmalRaj04' },
      { label: 'LinkedIn', href: 'https://www.linkedin.com/in/amal-raj-22985329b' },
      { label: 'résumé', href: '/resume.pdf' },
    ],
    closing: 'I usually reply within a day.',
  },

  editorial: {
    intro:
      'A final-year IT student in Chennai who starts with a real problem and builds the complete product around it. This is the short version of the walk: who I am, where I have worked, and what I have made.',
    aboutQuote: 'Start with a real problem; build the whole product around it.',
    headlines: {
      hello: "Hi, I'm Amal Raj",
      about: 'Quick to learn, keen to build',
      experience: 'One step at a time',
      projects: 'Things I made',
      contact: 'Write to me',
    },
    quotes: {
      about: 'Learning agentic workflows, LLMs and inference engineering.',
      experience: 'Every role, a landing on the way up.',
      projects: 'Hung on the wall, one frame at a time.',
      contact: 'I usually reply within a day.',
    },
    photo: 'amal-cutout.webp', // a transparent cut-out in src/assets/images/
    indexLabel: 'Rooms',
  },

  ui: {
    skipWalk: 'skip the walk →',
    takeWalk: 'take the walk instead →',
    stops: ['hello', 'bench', 'stairs', 'stall', 'pier'],
    backToStall: '← back to the stall',
    backToProjects: '← back to the projects',
    backRoom: 'more in the back room →',
    backRoomTitle: 'The back *room*.', // TODO
    projectLabel: 'Project',
    present: 'now',
    meta: { role: 'role', year: 'year', stack: 'stack', links: 'links' },
    walkAgain: 'walk again ↺',
    copied: 'copied!',
    footer: '© 2026 Amal Raj',
    walkPending: 'The walk is still being drawn.', // TODO: remove after milestone 2
    bookLabel: 'In the book on the bench:',
    usedAt: 'used at:',
    filterLabel: 'Show projects tagged',
    ogAlt:
      'A line drawing of a young man with a red scarf whose thread drifts into a paper plane.',
  },
};
