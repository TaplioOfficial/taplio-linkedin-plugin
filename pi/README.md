# Taplio for LinkedIn (Pi package)

Taplio for LinkedIn: 27 skills plus the Taplio MCP server to write, schedule and analyze LinkedIn posts, search Taplio's lead database for prospects, find inspiration, comment, like and connect through your Taplio account.

## Install

```bash
pi install npm:@taplio/pi-taplio-linkedin
```

The package brings the 27 skills and registers the Taplio MCP server (`https://mcp.taplio.com/`, OAuth). Then start Pi and sign in once:

```text
/mcp login taplio
```

Pi opens the Taplio sign-in in the browser. You sign in with your Taplio account; you can create one on the sign-in page. The tools show up as `mcp__taplio__*`; the skills load on demand, or run one with `/skill:<name>`, for example `/skill:linkedin-post-writer`.

The server is registered by the package's extension, so `pi mcp` shell commands (which do not load extensions) do not list it: sign in from a session with `/mcp`. If you already added a `taplio` server to `mcp.json`, that entry takes precedence.

## What's inside

- `skills/`: the 27 skills.
- `extensions/taplio.ts`: one call to `pi.registerMcpServer` that adds the Taplio MCP server. No dependencies, no other code.

The 27 skills:

- `linkedin-analytics-interpreter`: Translate raw LinkedIn analytics (impressions, engagement rate, profile visits, follower growth, top posts) into a clear diagnosis : what is working, what is not, and 3 specific actions to take next month.
- `linkedin-audience-persona-builder`: Build a sharp, post-ready persona of the user's target LinkedIn audience : role, pains, jobs to be done, vocabulary, aspirations, what content they consume, what objections they raise.
- `linkedin-carousel-builder`: Turn a topic, framework, or long-form idea into a LinkedIn carousel script (cover slide + value slides + CTA slide).
- `linkedin-comment-opportunity-finder`: Find the LinkedIn posts the user should comment on today to earn visibility, followers, and inbound.
- `linkedin-comment-reply-manager`: Clear the comment inbox under the user's own LinkedIn posts.
- `linkedin-connection-request-hook`: Write the note of a LinkedIn connection request that gets accepted and noticed.
- `linkedin-content-calendar-planner`: Generate a 4-week LinkedIn content calendar tuned to the user's pillars, posting cadence, and audience.
- `linkedin-content-pillars-builder`: Define 3 to 5 LinkedIn content pillars consistent with the user's positioning, plus 5 to 10 post topics for each pillar.
- `linkedin-cta-optimizer`: Rewrite the closing of a LinkedIn post to maximize the chosen outcome (comments, shares, profile visits, DM, link clicks, follows).
- `linkedin-daily-engagement-routine`: Run the user's daily 15-minute LinkedIn engagement session end to end : answer what is waiting under their own posts, pick today's 5 posts to comment on from the Taplio feeds, draft every reply and comment in their voice, get one batch approval, schedule everything, and close with the queue, yesterday's failures, and today's numbers.
- `linkedin-dm-opener`: Write the first DM after a LinkedIn connection request is accepted, or after a comment exchange turns into a connection.
- `linkedin-engagement-tracker`: Audit the user's LinkedIn commenting activity from the Taplio comment queue and history : what is still in draft, what is pending, what posted, what failed and why, how many comments and replies went out per day, and whether the commenting days line up with profile views and follower growth.
- `linkedin-engagement-watchlist-builder`: Build the bench of creators the user should engage with every day.
- `linkedin-hook-generator`: Generate 10 LinkedIn hooks for a given topic, using proven hook patterns (curiosity, contrarian, number, question, tension, before-after, callout).
- `linkedin-lead-list-builder`: Build a list of LinkedIn leads that match the user's ideal customer, from Taplio's lead database.
- `linkedin-niche-creator-finder`: Identify the top LinkedIn creators in a given niche, with their angle, format mix, posting frequency, and what makes their content work.
- `linkedin-niche-definer`: Help the user define (or sharpen) their LinkedIn niche : audience, problem they solve, unique angle, and one-line positioning.
- `linkedin-post-performance-critic`: Cold-read a LinkedIn post draft and audit it across 6 dimensions (hook, structure, scannability, specificity, CTA, voice).
- `linkedin-post-writer`: Write a publish-ready LinkedIn post from a raw idea.
- `linkedin-profile-optimizer`: Audit a LinkedIn profile (headline, banner copy, About, featured section, experience) and return prioritized fixes with rewritten copy.
- `linkedin-repurposer`: Convert an existing piece of content (blog post, tweet, YouTube video transcript, podcast snippet, Notion doc) into a native LinkedIn post.
- `linkedin-smart-comment-writer`: Write a LinkedIn comment that gets noticed by the post author and the audience, save it as a Taplio comment draft, and, only on the user's explicit go, schedule it to post under their name.
- `linkedin-story-extractor`: Extract a publishable LinkedIn story from a raw user experience.
- `linkedin-swipe-file-builder`: Help the user assemble a personal swipe file of high-performing LinkedIn posts, organized by hook pattern, format, and angle.
- `linkedin-trending-topics-scanner`: Surface the topics that are heating up right now in a given LinkedIn niche, with concrete angles the user can post about today.
- `linkedin-viral-post-analyzer`: Decode why a specific LinkedIn post performed unusually well.
- `linkedin-warm-lead-finder`: Turn the comments under the user's own LinkedIn posts into a ranked warm-lead list.

Each skill calls `get_me` first, so it works on your real LinkedIn voice, audience, posts and analytics.

## What the skills do with the MCP server

Through the Taplio MCP server, the skills read your Taplio profile settings, your posts, drafts and analytics, inspiration posts from other creators, leads from Taplio's lead database, and the comment threads worth engaging with. They can save drafts, schedule posts, draft and schedule comments and replies under your name, like posts and comments, and queue plain connection requests. All of it goes through your own Taplio account; the skills send nothing to any other service.

Nothing reaches LinkedIn without your say-so. Publishing a post, committing a comment or reply, liking, and sending a connection request are always gated behind your explicit confirmation.

This folder is generated by `node scripts/build-pi.mjs` from the repository root: edit `skills/` and `plugin.json` there, then rebuild, never this folder itself.

## Links

- Taplio MCP server: https://taplio.com/taplio-linkedin-mcp
- Source: https://github.com/TaplioOfficial/taplio-linkedin-plugin
- Support: https://intercom.help/taplio
- Privacy policy: https://taplio.com/our-privacy-policy
- Terms of service: https://taplio.com/terms-of-service

Taplio is an independent product. It is not affiliated with, endorsed by, or sponsored by LinkedIn. LinkedIn is a registered trademark of LinkedIn Corporation.

## License

MIT, see [LICENSE](LICENSE).
