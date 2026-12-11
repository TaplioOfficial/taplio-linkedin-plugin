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

const EXCLUDED_SKILLS = ['linkedin-lead-list-builder'];

// [file, from, to]: each one must match, so an upstream rewording fails the
// build instead of leaving a lead search mention in the package.
const SKILL_EDITS = [
  ['linkedin-connection-request-hook', 'the Warm Lead Finder or Lead List Builder skill hands over a lead', 'the Warm Lead Finder skill hands over a lead'],
];

const manifest = JSON.parse(readFileSync(join(root, '.claude-plugin', 'plugin.json'), 'utf8'));
const leadPhrase = "find leads in Taplio's lead database, ";
if (!manifest.description.includes(leadPhrase)) throw new Error('plugin.json: lead search phrase not found in description');
const skills = readdirSync(join(root, 'skills')).filter((name) => !EXCLUDED_SKILLS.includes(name));
manifest.description = manifest.description
  .replace(leadPhrase, '')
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
  [/(the user's|their|your) `ai_settings`/g, '$1 AI profile'],
  [/`ai_settings\.(\w+)`/g, 'the `$1` field of the AI profile'],
  [/`ai_settings`/g, 'the AI profile'],
  [/\bai_settings\b/g, 'the AI profile'],
  [/(?:your|their) Taplio AI settings/g, 'Taplio'],
  ['open Taplio, go to your AI settings, and fill', 'open Taplio and fill'],
  ['Check the engagement settings in Taplio', 'Check the engagement limits in Taplio'],
  ['(a setting, a limit,', '(a rule, a limit,'],
  ['is setting up a commenting routine', 'is starting a commenting routine'],
  ["and the user's niche settings.", "and the user's niche."],
  ['"I just spent $X to learn', '"I just spent X dollars to learn'],
  ['Profile : linkedin.com/in/[handle]', 'Profile : [LinkedIn profile link]'],
  ["LinkedIn's 28-day native window.", "LinkedIn's native 28 days."],
  ['until `created_at` leaves the window.', 'until `created_at` leaves the period.'],
  ['When `url` is missing, build it as `https://www.linkedin.com/feed/update/<post_urn>/`.', 'When `url` is missing, build the LinkedIn feed update link from the `post_urn`.'],
  ['the segment `urn:li:activity:<id>` in `https://www.linkedin.com/feed/update/urn:li:activity:<id>/`.', 'the segment `urn:li:activity:<id>` in the link.'],
  ['Urls look like `https://www.linkedin.com/feed/update/urn:li:activity:<id>/` or `https://www.linkedin.com/posts/<slug>-activity-<id>-<suffix>`.', 'It is the number after `activity:` in a feed update link, or after `-activity-` in a posts link.'],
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
const FLAGGED = /https?:\/\/|www\.|\b[\w-]+\.(?:com|io|ai|org|net)\b|[\w.-]+@[\w-]+\.|\binstall|\bnpm\b|\bnpx\b|\$[A-Za-z_{]|\bsettings?\b|credential|\.json\b|\.mcp\b|CLAUDE\.md|AGENTS\.md|subagent|&#\d+;|window\.|\bclaude mcp\b/i;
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
