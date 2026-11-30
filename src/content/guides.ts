import { bugGuide } from "./bug/guide";
import { safeGuide } from "./safe/guide";

/**
 * Guide pages for the comment keywords. Each one is served at /<slug>
 * (thatvibecoder.com/bug, /agent, /buddy, /mcp, /safe) by src/app/[guide]/page.tsx.
 */
export type Guide = {
  slug: string;
  keyword: string;
  /** Only guides marked ready are listed on /guides. Every guide still has its own page. */
  ready?: boolean;
  title: string;
  intro: string;
  /** Sections shown above the steps, such as what you need first. */
  before?: Section[];
  steps: { title: string; body: string; blocks?: Block[] }[];
  /** Sections shown below the steps, such as troubleshooting. */
  after?: Section[];
  /** Apps to try, each with a prompt people can copy. */
  apps?: { name: string; note?: string; prompt: string }[];
  /** Short honest notes shown at the end (limits, privacy). */
  notes?: string[];
};

export type Section = { title: string; blocks: Block[] };

/** One piece of a longer guide. Text, notes, list items and table cells can use `code` and **bold**. */
export type Block =
  | { type: "text" | "heading" | "note"; text: string }
  | { type: "list"; items: string[]; ordered?: boolean; start?: number }
  | { type: "flow"; items: string[] }
  | { type: "table"; head: string[]; rows: string[][] }
  | { type: "code"; label: string; code: string }
  /** A button that opens an outside page in a new tab. */
  | { type: "link"; label: string; href: string }
  /** Code read from a file. The path starts from src/content/. */
  | { type: "file"; label: string; file: string };

export const guides: Guide[] = [
  safeGuide,
  {
    slug: "mcp",
    keyword: "MCP",
    ready: true,
    title: "Connect Claude to your apps",
    intro:
      "MCP means Model Context Protocol: one common plug, like USB-C, so Claude can check your Gmail, Calendar, Drive or GitHub itself. Only the apps you sign in to, and only when you ask. Works on the free plan too.",
    steps: [
      { title: "Open Connectors", body: "On claude.ai or the Claude app, go to Customize, then Connectors." },
      { title: "Pick an app", body: "Select Discover, search for the app (Gmail, Google Drive and so on) and open it." },
      { title: "Connect and sign in", body: "Select Connect, sign in to that app and approve the access Claude asks for." },
      { title: "Turn it on in a chat", body: "In a chat, tap + then Connectors and switch the app on. Then ask, and approve when Claude asks to use it." },
    ],
    apps: [
      { name: "Gmail", prompt: "Summarise my unread emails from today" },
      { name: "Google Calendar", prompt: "What's on my calendar this week?" },
      { name: "Google Drive", prompt: "Find my latest resume and list the skills in it" },
      {
        name: "GitHub",
        note: "Listed as GitHub Integration. In a chat, tap + then Add from GitHub and pick a repo. It reads code and files, not commits or issues.",
        prompt: "Explain how login works in this repo",
      },
      {
        name: "Microsoft 365",
        note: "Outlook, OneDrive, Teams. Needs a work or school Microsoft account, and your company's admin has to allow it.",
        prompt: "Summarise my Outlook emails about the project launch",
      },
    ],
    notes: [
      "Claude can only see what your own account can see, and you can switch an app off in any chat.",
      "To disconnect, go to Customize, Connectors, open the app and select Disconnect.",
    ],
  },
  bugGuide,
  {
    slug: "agent",
    keyword: "AGENT",
    title: "Agents and skills",
    intro: "The chef and the recipe card from EP01, and the agent I built to make my own work easier.",
    steps: [
      { title: "Agent", body: "Plans, uses tools, checks the result and fixes it on its own, like the chef." },
      { title: "Skill", body: "A written recipe the agent follows for one kind of job, so the result is the same every time." },
    ],
  },
  {
    slug: "buddy",
    keyword: "BUDDY",
    title: "Get Hey Buddy",
    intro: "The desktop reminder buddy from the intro reel. Download and setup steps go here.",
    steps: [
      { title: "Download", body: "Coming soon: a single Windows .exe you can double-click." },
      { title: "Add a reminder", body: "Type the task, pick In 15 min, In 1 hour, Tomorrow 9 AM or a custom time." },
      { title: "Meet Buddy", body: "When it is due, Buddy walks in and asks if it is done. No brings him back in five minutes." },
    ],
  },
];

export const getGuide = (slug: string) => guides.find((g) => g.slug === slug);
