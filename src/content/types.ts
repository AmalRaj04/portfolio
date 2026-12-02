// Types for the single content file (src/content/site.ts).
// Titles may mark ONE word as italic with *asterisks*, e.g. 'A place to *sit*.'

export type SkillGroup = 'languages' | 'frameworks' | 'tools' | 'design';

/** Landing objects available in src/art/objects/. */
export type LandingObject = 'lamp' | 'laptop' | 'books' | 'plant' | 'toolbox' | 'telescope';

/** Year-month, e.g. '2025-06'. */
export type YearMonth = `${number}-${number}`;

export interface ExperienceEntry {
  role: string;
  org: string;
  start: YearMonth;
  /** null = current role. */
  end: YearMonth | null;
  lines: string[];
  object: LandingObject;
}

export interface Skill {
  name: string;
  group: SkillGroup;
  /** Index into `experience` where you started using it; -1 = before any role. */
  since: number;
}

export interface ProjectCard {
  /** Matches src/content/projects/<slug>.md */
  slug: string;
  no: number;
  title: string;
  line: string;
  tags: string[];
  /** File name in src/assets/projects/ */
  image: string;
  /** Alt text for the project image. */
  alt: string;
  /** Only featured projects hang on the stall (max 6). */
  featured: boolean;
}

export interface Link {
  label: string;
  href: string;
}

export interface SiteContent {
  name: string;
  /** What you do, max 12 words. */
  tagline: string;
  /** Short description for search engines and link previews. */
  description: string;
  hello: {
    label: string;
    /** Display line; '{name}' is replaced with the italic name. */
    greeting: string;
    scrollHint: string;
  };
  about: {
    label: string;
    title: string;
    paragraphs: string[];
    currently: string[];
    marginNote: { text: string; anchor: string };
    bookSpreads: { caption: string; art: string }[];
  };
  experienceSection: { label: string; title: string; skillsTitle: string };
  experience: ExperienceEntry[];
  skillGroups: Record<SkillGroup, string>;
  skills: Skill[];
  projectsSection: { label: string; title: string; filters: string[] };
  projects: ProjectCard[];
  contact: {
    label: string;
    title: string;
    email: string;
    links: Link[];
    closing: string;
  };
  /** The editorial view (/plain): framed rooms, one per part of the story. */
  editorial: {
    /** Two or three sentences under the Hello headline. */
    intro: string;
    /** A short line set large in the About room's margin. */
    aboutQuote: string;
    /** One short headline per room, set in caps. */
    headlines: {
      hello: string;
      about: string;
      experience: string;
      projects: string;
      contact: string;
    };
    /** One quoted line under each headline (the Hello room uses the tagline). */
    quotes: { about: string; experience: string; projects: string; contact: string };
    /**
     * Optional: a cut-out photo of you (transparent PNG) in src/assets/images/, shown in the Hello
     * room. Without it the room shows the line-art portrait.
     */
    photo?: string;
    /** Label for the room index (the dial, top right). */
    indexLabel: string;
  };
  ui: {
    skipWalk: string;
    takeWalk: string;
    stops: [string, string, string, string, string];
    backToStall: string;
    /** The same sign when you came from the editorial view (/plain). */
    backToProjects: string;
    backRoom: string;
    backRoomTitle: string;
    projectLabel: string;
    present: string;
    meta: { role: string; year: string; stack: string; links: string };
    walkAgain: string;
    copied: string;
    footer: string;
    walkPending: string;
    /** Screen-reader lead-in for the book spreads on the bench. */
    bookLabel: string;
    /** Lead-in for the note on a vine leaf: 'used at: Org A, Org B'. */
    usedAt: string;
    /** Label for the chalkboard filter buttons (screen readers). */
    filterLabel: string;
    /** Alt text for the link-preview image. */
    ogAlt: string;
  };
}
