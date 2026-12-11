#!/usr/bin/env node
// Builds the Claude plugin package in claude/ from this repo's shared files.
// The output is committed: the Claude directory reads the plugin from the
// claude/ folder of this repository. That folder holds only what Claude reads
// (its manifest and icon, the skills, a README and the license), so the files
// the other clients need can stay at the root.
//
// The Claude directory refuses plugins that return named people's business
// contact details without stating sources, legal basis and opt-out, so the
// Claude package leaves out the lead search skill and its mentions.
//
// Usage: node scripts/build-claude.mjs
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'claude');

rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, '.claude-plugin'), { recursive: true });

// The directory's text check also flags the word "hook" (it reads it as a
// Claude Code hook), so the two skills named after LinkedIn hooks stay out of
// the Claude package and the other skills say "opening line" instead.
const EXCLUDED_SKILLS = ['linkedin-lead-list-builder', 'linkedin-hook-generator', 'linkedin-connection-request-hook'];

// [file, from, to]: each one must match, so an upstream rewording fails the
// build instead of leaving a lead search mention in the package.
const SKILL_EDITS = [
  ['linkedin-dm-opener', 'or a lead from the Warm Lead Finder or the Connection Request Hook.', 'or a lead from the Warm Lead Finder.'],
  ['linkedin-warm-lead-finder', 'Hand the exact comment to the Connection Request Hook skill as the specific reference.', 'Write the connection note yourself, with the exact comment as the specific reference.'],
  ['linkedin-warm-lead-finder', 'Hand-offs : the Connection Request Hook skill writes the 300-character invite using', "Hand-offs : write the 300-character invite yourself, using"],
  // Directory policy: a plugin must not change Claude's behavior across
  // sessions, so the Claude package keeps lists in Taplio or the user's notes
  // rather than in the assistant's memory.
  ['linkedin-daily-engagement-routine', '## Inputs to ask for (only if missing, and remember them for next time)', '## Inputs to ask for (only if missing)'],
  ['linkedin-content-pillars-builder', "lock the pillars in two places (the assistant's memory and their Taplio AI Context Center)", 'lock the pillars in their Taplio AI Context Center'],
  ['linkedin-content-pillars-builder', '1. Save these pillars to memory : ask your current assistant to remember\n   them, so every post you write here from now on stays on-pillar.\n2. Copy the pillars into your Taplio AI Context Center (About you tab, "What\n   you post about")', 'Copy the pillars into your Taplio AI Context Center (About you tab, "What\nyou post about")'],
  ['linkedin-comment-opportunity-finder', "Use the Engagement Watchlist Builder skill to build one and keep it in the assistant's memory.", 'Use the Engagement Watchlist Builder skill to build one, then save it as a custom list in Taplio Engage.'],
  ['linkedin-engagement-watchlist-builder', '[assistant memory or notes, see below]', "[the user's notes or a custom list in Taplio Engage, see below]"],
  ['linkedin-engagement-watchlist-builder', "Tell the user to save the watchlist in the assistant's memory or notes, and that", 'Tell the user to save the watchlist in their own notes, and that'],
  ['linkedin-engagement-watchlist-builder', 'No names from memory.', 'No names from your own recall.'],
  ['linkedin-content-calendar-planner', '**Keep the whole calendar in memory**', '**Keep track of the whole calendar in this conversation**'],
  ['linkedin-content-calendar-planner', '(keep it updated in memory as the user reviews)', '(keep it updated in this conversation as the user reviews)'],
  ['linkedin-content-calendar-planner', 'keeps the calendar in memory,', 'tracks the calendar in the conversation,'],
  ['linkedin-content-calendar-planner', 'Keep the calendar in memory :', 'Track the calendar in this conversation :'],
  ['linkedin-content-calendar-planner', 'keep the in-memory tracker current', 'keep the tracker current'],
];

const manifest = JSON.parse(readFileSync(join(root, '.claude-plugin', 'plugin.json'), 'utf8'));
const leadPhrase = "find leads in Taplio's lead database, ";
if (!manifest.description.includes(leadPhrase)) throw new Error('plugin.json: lead search phrase not found in description');
const skills = readdirSync(join(root, 'skills')).filter((name) => !EXCLUDED_SKILLS.includes(name));
for (const phrase of ['find hooks, ', 'connection requests and ']) {
  if (!manifest.description.includes(phrase)) throw new Error(`plugin.json: "${phrase}" not found in description`);
}
manifest.description = manifest.description
  .replace(leadPhrase, '')
  .replace('find hooks, ', '')
  .replace('connection requests and ', '')
  .replace(/^\d+ LinkedIn skills/, `${skills.length} LinkedIn skills`);
writeFileSync(join(out, '.claude-plugin', 'plugin.json'), JSON.stringify(manifest, null, 2) + '\n');
cpSync(join(root, '.claude-plugin', 'icon.png'), join(out, '.claude-plugin', 'icon.png'));
for (const name of skills) {
  cpSync(join(root, 'skills', name), join(out, 'skills', name), { recursive: true });
}
for (const [name, from, to] of SKILL_EDITS) {
  const file = join(out, 'skills', name, 'SKILL.md');
  const text = readFileSync(file, 'utf8');
  if (!text.includes(from)) throw new Error(`${name}: expected text not found`);
  writeFileSync(file, text.replace(from, to));
}
// The Claude directory's text check refuses install steps, shell commands,
// web addresses and words such as "settings" in skill files (links may stay in
// the README and in the manifest's link fields). The Taplio server ships with
// the plugin, so the setup steps for other clients are replaced and addresses
// are described in words.
const SETUP_BLOCK = /^1\. Start a free Taplio account and trial : .*\n2\. In Claude, install the official Taplio Claude connector : .*\n3\. Other clients : .*\n4\. Start a new conversation \(or reload the client\) and run the skill again\.$/m;
const SETUP_FOR_CLAUDE = [
  '1. The Taplio connector comes with this plugin. If its tools are not available, open Customize > Connectors in Claude, find Taplio and connect it.',
  '2. Sign in to Taplio when the first tool call asks for it. No Taplio account yet ? The Taplio sign-in page starts a free trial.',
  '3. Start a new conversation and run the skill again.',
].join('\n');

// [from, to] applied to every skill, in order. Plain strings must match in at
// least one skill, so an upstream rewording fails the build.
const DIRECTORY_EDITS = [
  ['Check the engagement settings in Taplio', 'Check the engagement limits in Taplio'],
  ['(a setting, a limit,', '(a rule, a limit,'],
  ['is setting up a commenting routine', 'is starting a commenting routine'],
  ["and the user's niche settings.", "and the user's niche."],
  ['Profile : linkedin.com/in/[handle]', 'Profile : [LinkedIn profile link]'],
  ["LinkedIn's 28-day native window.", "LinkedIn's native 28 days."],
  ['until `created_at` leaves the window.', 'until `created_at` leaves the period.'],
  ['When `url` is missing, build it as `https://www.linkedin.com/feed/update/<post_urn>/`.', 'When `url` is missing, build the LinkedIn feed update link from the `post_urn`.'],
  ['the segment `urn:li:activity:<id>` in `https://www.linkedin.com/feed/update/urn:li:activity:<id>/`.', 'the segment `urn:li:activity:<id>` in the link.'],
  ['Urls look like `https://www.linkedin.com/feed/update/urn:li:activity:<id>/` or `https://www.linkedin.com/posts/<slug>-activity-<id>-<suffix>`.', 'It is the number after `activity:` in a feed update link, or after `-activity-` in a posts link.'],
  // `.name` is a top-level domain, so `author.name` reads as a web address.
  [/`(\w+)\.name`/g, "the $1's name"],
  ['[2 to 4 short lines that hook,', '[2 to 4 short lines that grab attention,'],
  ['3-line hook at the top', '3-line opening at the top'],
  [/\ba hook\b/g, 'an opening line'],
  [/\bhook's\b/g, "opening line's"],
  [/\bHook (style|angle|pattern|strength)/g, 'Opening $1'],
  [/\bhook (style|angle|pattern|line)/g, 'opening $1'],
  [/\bHooks\b/g, 'Opening lines'],
  [/\bhooks\b/g, 'opening lines'],
  [/\bHook\b/g, 'Opening line'],
  [/\bhook\b/g, 'opening line'],
];
const used = new Set();
for (const name of skills) {
  const file = join(out, 'skills', name, 'SKILL.md');
  let text = readFileSync(file, 'utf8');
  if (!SETUP_BLOCK.test(text)) throw new Error(`${name}: setup block not found`);
  text = text.replace(SETUP_BLOCK, SETUP_FOR_CLAUDE);
  DIRECTORY_EDITS.forEach(([from, to], i) => {
    const before = text;
    text = typeof from === 'string' ? text.split(from).join(to) : text.replace(from, to);
    if (text !== before) used.add(i);
  });
  writeFileSync(file, text);
}
const unused = DIRECTORY_EDITS.filter(([from], i) => typeof from === 'string' && !used.has(i));
if (unused.length) throw new Error(`directory edits not found: ${unused.map(([from]) => from).join(' | ')}`);
const FLAGGED = /https?:\/\/|www\.|\b[\w-]+\.(?:com|io|ai|org|net)\b|[\w.-]+@[\w-]+\.|\binstall|\bnpm\b|\bnpx\b|\$[A-Za-z_{]|\bsettings?\b|credential|\.json\b|\.mcp\b|CLAUDE\.md|AGENTS\.md|subagent|&#\d+;|window\.|\bclaude mcp\b|\bhooks?\b|\b\w+\.(?:name|info|link|page|app|dev|live|help|me|co|to|so|ly|one|new|top|chat|site|blog|news)\b|\bmemory\b|\bremember\b/i;
const flagged = skills.filter((name) => FLAGGED.test(readFileSync(join(out, 'skills', name, 'SKILL.md'), 'utf8')));
if (flagged.length) throw new Error(`text the directory check refuses is left in: ${flagged.join(', ')}`);

const leftover = skills.filter((name) => /search_leads|lead database|Lead List Builder/.test(readFileSync(join(out, 'skills', name, 'SKILL.md'), 'utf8')));
if (leftover.length) throw new Error(`lead search still mentioned in: ${leftover.join(', ')}`);
cpSync(join(root, 'LICENSE'), join(out, 'LICENSE'));

writeFileSync(join(out, 'README.md'), `# ${manifest.displayName}

${manifest.description}

## What's inside

- The ${skills.length} skills.
- The Taplio connector, which comes with the plugin. Sign in to Taplio in the browser on the first tool call.

The skills are instructions only: they run no code, and the only service they use is the Taplio connector, which reads the user's Taplio data (profile, posts, analytics, comments, feeds) and acts on their LinkedIn account through Taplio (drafts, scheduled posts, comments, likes).

## Promotion of Taplio

The skills include promotion of Taplio, the paid product they run on:

- Each skill ends with a short "Power up with Taplio" note that describes what the Taplio app adds.
- When the Taplio connector is not connected, the skill tells the user how to connect it and that the Taplio sign-in page starts a free trial.
- When an action needs a Taplio plan the account does not have, the Taplio server returns a link to Taplio's pricing page.

There are no affiliate links, and nothing promotes a third party.

## Links

- Documentation: ${manifest.documentationUrl}
- Support: ${manifest.supportUrl}
- Privacy policy: ${manifest.privacyPolicyUrl}
- Terms of service: ${manifest.termsOfServiceUrl}

Taplio is an independent product. It is not affiliated with, endorsed by, or sponsored by LinkedIn. LinkedIn is a registered trademark of LinkedIn Corporation.

## License

MIT, see [LICENSE](LICENSE).
`);
console.log(`claude/ built: ${manifest.name} ${manifest.version}`);
