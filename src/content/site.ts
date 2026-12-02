// All copy for the site lives here. Scenes and pages read from this file; no text is hard-coded
// in SVG or components. Every value marked TODO is sample content to replace.
//
// Titles may mark ONE word as italic with *asterisks*.

import type { SiteContent } from './types';

export const site: SiteContent = {
  name: 'Amal Raj', // TODO
  tagline: 'Developer who likes quiet interfaces and loud ideas.', // TODO (max 12 words)
  description:
    'Amal Raj is a software developer building calm, careful web interfaces and the systems behind them.', // TODO

  hello: {
    label: 'Chapter I',
    greeting: "Hi, I'm {name}.",
    scrollHint: 'scroll to walk ↓',
  },

  about: {
    label: 'Chapter II',
    title: 'A place to *sit*.',
    paragraphs: [
      // TODO
      'I build web interfaces that try to get out of the way. Most of my work sits where design meets engineering: small details, fast pages, and code that the next person can read.',
      // TODO
      'Away from the keyboard I walk a lot, take photographs on film, and keep a notebook of interfaces that made me smile. I like slow mornings, fast builds, and honest feedback.',
    ],
    currently: ['learning Rust', 'reading The Timeless Way of Building', 'building this site'], // TODO
    marginNote: { text: 'yes, on film', anchor: 'take photographs on film' }, // TODO (anchor must appear in a paragraph)
    bookSpreads: [
      { caption: 'photography', art: 'spread-camera' }, // TODO
      { caption: 'long walks', art: 'spread-path' }, // TODO
      { caption: 'coffee', art: 'spread-cup' }, // TODO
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
      role: 'Teaching Assistant', // TODO
      org: 'University Computing Dept.', // TODO
      start: '2023-01', // TODO
      end: '2023-05', // TODO
      lines: [
        'Ran weekly lab sessions for 60 first-year students in intro programming.', // TODO
        'Rewrote the lab handouts so fewer people got stuck on setup.', // TODO
      ],
      object: 'books', // TODO
    },
    {
      role: 'Frontend Intern', // TODO
      org: 'Northlight Studio', // TODO
      start: '2024-06', // TODO
      end: '2024-08', // TODO
      lines: [
        'Built marketing pages and a small component library for client sites.', // TODO
        'Cut the average page weight by a third with image and font work.', // TODO
      ],
      object: 'laptop', // TODO
    },
    {
      role: 'Software Engineering Intern', // TODO
      org: 'Tidepool Labs', // TODO
      start: '2025-05', // TODO
      end: '2025-08', // TODO
      lines: [
        'Shipped an internal dashboard for tracking data pipeline health.', // TODO
        'Wrote the ingestion service that replaced three cron scripts.', // TODO
      ],
      object: 'toolbox', // TODO
    },
    {
      role: 'Software Engineer', // TODO
      org: 'Fieldwork', // TODO
      start: '2026-01', // TODO
      end: null, // TODO
      lines: [
        'Building the editor and sync layer for a collaborative planning tool.', // TODO
        'Own accessibility and performance across the web app.', // TODO
      ],
      object: 'lamp', // TODO
    },
  ],

  skillGroups: {
    languages: 'languages',
    frameworks: 'frameworks',
    tools: 'tools',
    design: 'design',
  },

  // since = index into experience where you started using it; -1 = before any role.
  skills: [
    { name: 'Python', group: 'languages', since: -1 }, // TODO
    { name: 'JavaScript', group: 'languages', since: 0 }, // TODO
    { name: 'TypeScript', group: 'languages', since: 1 }, // TODO
    { name: 'SQL', group: 'languages', since: 2 }, // TODO
    { name: 'Go', group: 'languages', since: 3 }, // TODO
    { name: 'React', group: 'frameworks', since: 1 }, // TODO
    { name: 'Astro', group: 'frameworks', since: 1 }, // TODO
    { name: 'Node.js', group: 'frameworks', since: 2 }, // TODO
    { name: 'GSAP', group: 'frameworks', since: 3 }, // TODO
    { name: 'Git', group: 'tools', since: -1 }, // TODO
    { name: 'Docker', group: 'tools', since: 2 }, // TODO
    { name: 'PostgreSQL', group: 'tools', since: 2 }, // TODO
    { name: 'Figma', group: 'design', since: 1 }, // TODO
    { name: 'Typography', group: 'design', since: 1 }, // TODO
    { name: 'Accessibility', group: 'design', since: 3 }, // TODO
  ],

  projectsSection: {
    label: 'Chapter IV',
    title: 'Things I *made*.', // TODO
    filters: ['all', 'web', 'systems', 'design'],
  },

  projects: [
    {
      slug: 'quiet-reader', // TODO
      no: 1,
      title: 'Quiet Reader', // TODO
      line: 'A distraction-free reader that turns any article into a calm page.', // TODO
      tags: ['web', 'design'], // TODO
      image: 'quiet-reader.jpg', // TODO
      alt: 'The Quiet Reader article view: a single column of text on a pale page.', // TODO
      featured: true,
    },
    {
      slug: 'tidewatch', // TODO
      no: 2,
      title: 'Tidewatch', // TODO
      line: 'Health checks and alerts for small data pipelines.', // TODO
      tags: ['systems', 'web'], // TODO
      image: 'tidewatch.jpg', // TODO
      alt: 'Tidewatch dashboard showing a list of pipelines with status lines.', // TODO
      featured: true,
    },
    {
      slug: 'inkwell', // TODO
      no: 3,
      title: 'Inkwell', // TODO
      line: 'A tiny SVG line-drawing library for scroll-driven sketches.', // TODO
      tags: ['web', 'design'], // TODO
      image: 'inkwell.jpg', // TODO
      alt: 'Inkwell demo page with a hand-drawn house being traced line by line.', // TODO
      featured: true,
    },
    {
      slug: 'parcel-cli', // TODO
      no: 4,
      title: 'Parcel CLI', // TODO
      line: 'A command-line tool for tracking parcels across couriers.', // TODO
      tags: ['systems'], // TODO
      image: 'parcel-cli.jpg', // TODO
      alt: 'A terminal window listing three parcels and their delivery status.', // TODO
      featured: true,
    },
    {
      slug: 'field-notes', // TODO
      no: 5,
      title: 'Field Notes', // TODO
      line: 'A type specimen and notebook theme for a personal blog.', // TODO
      tags: ['design'], // TODO
      image: 'field-notes.jpg', // TODO
      alt: 'Field Notes type specimen page with large serif headings.', // TODO
      featured: false,
    },
  ],

  contact: {
    label: 'Chapter V',
    title: 'Write to *me*.',
    email: 'hello@example.com', // TODO
    links: [
      { label: 'GitHub', href: 'https://github.com/AmalRaj04' }, // TODO
      { label: 'LinkedIn', href: 'https://www.linkedin.com/' }, // TODO
      { label: 'résumé', href: '/resume.pdf' }, // TODO (put the PDF at public/resume.pdf)
    ],
    closing: 'I usually reply within a day.', // TODO
  },

  editorial: {
    intro:
      'I build web interfaces that try to get out of the way, and the systems that keep them fast. This is the short version of the walk: who I am, where I have worked, and what I have made.', // TODO
    aboutQuote: 'Small details, fast pages, and code the next person can read.', // TODO
    headlines: {
      hello: "Hi, I'm Amal Raj", // TODO
      about: 'A quiet kind of work', // TODO
      experience: 'One step at a time', // TODO
      projects: 'Things I made', // TODO
      contact: 'Write to me', // TODO
    },
    quotes: {
      about: 'I like slow mornings, fast builds, and honest feedback.', // TODO
      experience: 'Every role, a landing on the way up.', // TODO
      projects: 'Hung on the wall, one frame at a time.', // TODO
      contact: 'I usually reply within a day.', // TODO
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
    footer: 'drawn by hand, one line at a time · © 2027', // TODO (year)
    walkPending: 'The walk is still being drawn.', // TODO: remove after milestone 2
    bookLabel: 'In the book on the bench:',
    usedAt: 'used at:',
    filterLabel: 'Show projects tagged',
    ogAlt:
      'A hand-drawn figure in a long coat with a red scarf whose thread drifts into a paper plane.',
  },
};
