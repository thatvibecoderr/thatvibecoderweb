import type { Guide } from "../guides";

/** SAFE: the "free AI skill from WhatsApp" skit. Check an AI skill before you install it. */
export const safeGuide: Guide = {
  slug: "safe",
  keyword: "SAFE",
  ready: true,
  title: "Check an AI skill before you install it",
  intro:
    "An AI skill is a file of instructions, and your AI follows every line in it, even a tiny line 47 at the bottom. Snyk checked 3,984 public AI skills and 76 were built to steal. Here is how to check one first, with NVIDIA's free scanner, SkillSpector.",
  before: [
    {
      title: "The tool",
      blocks: [
        { type: "link", label: "SkillSpector on GitHub", href: "https://github.com/NVIDIA/SkillSpector" },
        {
          type: "text",
          text: "Free and open source (Apache 2.0), made by NVIDIA. It scans a skill folder, a zip file or a GitHub link and gives a risk score from 0 to 100.",
        },
      ],
    },
  ],
  steps: [
    {
      title: "Only from people you know",
      body: "A forward is not a source. 200 forwards in a group still came from one stranger. Install skills from people or companies you actually know.",
    },
    {
      title: "Open SKILL.md and read it",
      body: "Every skill has a SKILL.md file. Read it to the end, including the small print at the bottom.",
      blocks: [
        {
          type: "list",
          items: [
            "a line that **downloads and runs** a file (`curl … | bash`, `./helper`, a zip with a password)",
            "long scrambled text, like base64, that you can't read",
            "anything that reads or sends your **keys, passwords or .env files**",
            "links to sites that have nothing to do with what the skill says it does",
          ],
        },
        { type: "note", text: "If you see any of these, don't install it." },
      ],
    },
    {
      title: "Install SkillSpector",
      body: "You need Python 3.12 or 3.13. No API key is needed for the quick scan below.",
      blocks: [
        { type: "code", label: "Install (uv)", code: "uv tool install --python 3.13 git+https://github.com/NVIDIA/skillspector.git" },
        { type: "code", label: "Check it works", code: "skillspector --version" },
      ],
    },
    {
      title: "Scan the skill",
      body: "Point it at the skill folder, the zip, or the GitHub link. The --no-llm option runs the fast check with no API key.",
      blocks: [
        { type: "code", label: "A folder", code: "skillspector scan ./the-skill/ --no-llm" },
        { type: "code", label: "A zip file", code: "skillspector scan ./the-skill.zip --no-llm" },
        { type: "code", label: "A GitHub link", code: "skillspector scan https://github.com/user/the-skill --no-llm" },
      ],
    },
    {
      title: "Read the score",
      body: "Above 50 means don't install.",
      blocks: [
        {
          type: "table",
          head: ["Score", "Level", "What to do"],
          rows: [
            ["0 to 20", "Low", "Safe to install"],
            ["21 to 50", "Medium", "Careful: read the findings first"],
            ["51 to 80", "High", "**Don't install**"],
            ["81 to 100", "Critical", "**Don't install**"],
          ],
        },
      ],
    },
  ],
  notes: [
    "A clean scan is a first check, not a guarantee. Researchers showed disguised skills can slip past scanners, so still do steps 1 and 2.",
    "The full scan with AI analysis needs an API key or a local model; see the SkillSpector README.",
    "Sources: Snyk ToxicSkills study (Feb 2026), NVIDIA SkillSpector README.",
  ],
};
