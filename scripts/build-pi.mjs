#!/usr/bin/env node
// Builds the Pi package in pi/ from this repo's shared files. The output is
// committed and published to npm, where the `pi-package` keyword lists it in
// the Pi package gallery (https://pi.dev/packages).
//
// A Pi package cannot declare an MCP server in its manifest, so it ships a
// one-call extension (extensions/taplio.ts) that registers the Taplio MCP
// server when Pi loads it. The skills get one edit: the setup step tells Pi
// users to sign in with /mcp login instead of adding the server by hand.
//
// Usage: node scripts/build-pi.mjs
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'pi');
const NAME = '@taplio/pi-taplio-linkedin';
const MCP_URL = 'https://mcp.taplio.com/';

rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, 'extensions'), { recursive: true });

const shared = JSON.parse(readFileSync(join(root, 'plugin.json'), 'utf8'));
// Version and gallery metadata that are not shared with the other packages.
const piMeta = JSON.parse(readFileSync(join(root, 'scripts', 'pi-meta.json'), 'utf8'));
const skills = readdirSync(join(root, 'skills')).filter((name) => !name.startsWith('.')).sort();

const prefix = /^Run your LinkedIn from your AI agent: \d+ skills/;
if (!prefix.test(shared.description)) throw new Error('plugin.json: description prefix not found');
const description = shared.description.replace(prefix, `Taplio for LinkedIn: ${skills.length} skills`);

// Each skill's setup steps must contain this line, so an upstream rewording
// fails the build instead of leaving Pi users without the sign-in step.
const SETUP_FROM = '3. Other clients : in Claude Code, run';
const SETUP_TO = '3. In Pi, the Taplio package already adds the Taplio MCP server : run `/mcp login taplio` and sign in to your Taplio account. Other clients : in Claude Code, run';

for (const name of skills) {
  cpSync(join(root, 'skills', name), join(out, 'skills', name), { recursive: true });
  const file = join(out, 'skills', name, 'SKILL.md');
  const text = readFileSync(file, 'utf8');
  if (text.split(SETUP_FROM).length !== 2) throw new Error(`${name}: setup step not found exactly once`);
  writeFileSync(file, text.replace(SETUP_FROM, SETUP_TO));
}
cpSync(join(root, 'LICENSE'), join(out, 'LICENSE'));

const serverDescription = 'Taplio for LinkedIn: the user\'s LinkedIn profile, posts, drafts, scheduling, analytics, inspiration, leads, comments, likes and connection requests, through their Taplio account.';
writeFileSync(join(out, 'extensions', 'taplio.ts'), `// Registers the Taplio MCP server (${MCP_URL}, OAuth) for the session.
// Sign in with /mcp login taplio. A "taplio" server in mcp.json takes precedence.
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

export default function taplio(pi: ExtensionAPI) {
  pi.registerMcpServer("taplio", {
    url: "${MCP_URL}",
    description: ${JSON.stringify(serverDescription)},
  });
}
`);

const pkg = {
  name: NAME,
  version: piMeta.version,
  description,
  keywords: ['pi-package', 'linkedin', 'taplio', 'mcp', 'skills', 'social-media', 'personal-branding'],
  homepage: shared.homepage,
  bugs: { url: `${shared.repository}/issues` },
  repository: { type: 'git', url: `git+${shared.repository}.git`, directory: 'pi' },
  license: shared.license,
  author: { name: 'Taplio', email: 'support@taplio.com', url: 'https://taplio.com' },
  files: ['extensions', 'skills', 'README.md', 'LICENSE'],
  pi: {
    extensions: ['./extensions'],
    skills: ['./skills'],
    image: piMeta.image,
  },
  peerDependencies: { '@earendil-works/pi-coding-agent': '*' },
  peerDependenciesMeta: { '@earendil-works/pi-coding-agent': { optional: true } },
  publishConfig: { access: 'public' },
};
writeFileSync(join(out, 'package.json'), JSON.stringify(pkg, null, 2) + '\n');

// One line per skill: its name and the first sentence of its description.
const skillLines = skills.map((name) => {
  const text = readFileSync(join(root, 'skills', name, 'SKILL.md'), 'utf8');
  const match = text.match(/^description:\s*"?(.+?)"?\s*$/m);
  if (!match) throw new Error(`${name}: description not found`);
  const first = match[1].match(/^.*?\.(?=\s|$)/);
  return `- \`${name}\`: ${(first ? first[0] : match[1]).trim()}`;
});

const tick = '`';
const fence = tick.repeat(3);
writeFileSync(join(out, 'README.md'), `# Taplio for LinkedIn (Pi package)

${description}

## Install

${fence}bash
pi install npm:${NAME}
${fence}

The package brings the ${skills.length} skills and registers the Taplio MCP server (${tick}${MCP_URL}${tick}, OAuth). Then start Pi and sign in once:

${fence}text
/mcp login taplio
${fence}

Pi opens the Taplio sign-in in the browser. You sign in with your Taplio account; you can create one on the sign-in page. The tools show up as ${tick}mcp__taplio__*${tick}; the skills load on demand, or run one with ${tick}/skill:<name>${tick}, for example ${tick}/skill:linkedin-post-writer${tick}.

The server is registered by the package's extension, so ${tick}pi mcp${tick} shell commands (which do not load extensions) do not list it: sign in from a session with ${tick}/mcp${tick}. If you already added a ${tick}taplio${tick} server to ${tick}mcp.json${tick}, that entry takes precedence.

## What's inside

- ${tick}skills/${tick}: the ${skills.length} skills.
- ${tick}extensions/taplio.ts${tick}: one call to ${tick}pi.registerMcpServer${tick} that adds the Taplio MCP server. No dependencies, no other code.

The ${skills.length} skills:

${skillLines.join('\n')}

Each skill calls ${tick}get_me${tick} first, so it works on your real LinkedIn voice, audience, posts and analytics.

## What the skills do with the MCP server

Through the Taplio MCP server, the skills read your Taplio profile settings, your posts, drafts and analytics, inspiration posts from other creators, leads from Taplio's lead database, and the comment threads worth engaging with. They can save drafts, schedule posts, draft and schedule comments and replies under your name, like posts and comments, and queue plain connection requests. All of it goes through your own Taplio account; the skills send nothing to any other service.

Nothing reaches LinkedIn without your say-so. Publishing a post, committing a comment or reply, liking, and sending a connection request are always gated behind your explicit confirmation.

This folder is generated by ${tick}node scripts/build-pi.mjs${tick} from the repository root: edit ${tick}skills/${tick} and ${tick}plugin.json${tick} there, then rebuild, never this folder itself.

## Links

- Taplio MCP server: ${shared.homepage}
- Source: ${shared.repository}
- Support: https://intercom.help/taplio
- Privacy policy: https://taplio.com/our-privacy-policy
- Terms of service: https://taplio.com/terms-of-service

Taplio is an independent product. It is not affiliated with, endorsed by, or sponsored by LinkedIn. LinkedIn is a registered trademark of LinkedIn Corporation.

## License

MIT, see [LICENSE](LICENSE).
`);
console.log(`pi/ built: ${pkg.name} ${pkg.version} (${skills.length} skills)`);
