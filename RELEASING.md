# Release the Radiant plugin

This repository holds one plugin for Claude, ChatGPT and Codex. You edit the skills and one config file, and `scripts/sync.mjs` writes every manifest from them, checks the result and builds the ChatGPT package.

## What you edit

| File | What it holds |
| --- | --- |
| `skills/<name>/SKILL.md` | The skills. Every assistant loads the same files. |
| `plugin.config.json` | Name, version, descriptions, links, example prompts, and the ChatGPT listing and review fields. |
| `README.md` | Everything except the example prompts, which come from `plugin.config.json`. |
| `assets/logo.png` | The icon for every listing: a square PNG, 512 × 512. |

Write skills for any assistant: say "the assistant" or "the user", not "Claude" or "ChatGPT". ChatGPT review rejects assistant-specific wording, and the script reports it.

## What the script writes

Don't edit these files by hand. The `Check` workflow fails if one differs from what the script writes.

| File | Used by |
| --- | --- |
| `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`, `.mcp.json` | Claude Code and Claude's directory |
| `plugin.json`, `mcp.json` | ChatGPT and Codex, in the Agent Plugins format |
| `.agents/plugins/marketplace.json` | `codex plugin marketplace add` |
| `dist/societies-radiant-<version>.zip` | The ChatGPT upload. It isn't committed. |

## Release a change

1. Change the skills or `plugin.config.json`.
2. Run the sync with a version bump. Use `patch` for wording fixes and `minor` for new skills or listing changes:

   ```bash
   node scripts/sync.mjs --bump patch --radiant ~/Developer/radiant
   ```

   The `--radiant` option points at a checkout of Radiant's `main` branch. The script uses it to check the README's tool tables and the ChatGPT test cases against the server's tool registry.

   The script then does the following:

   - Checks the listing limits, the review test cases, the logo and the skills.
   - Runs `claude plugin validate --strict`.
   - Installs the plugin into a temporary Codex home and checks that Codex registers the Radiant server.
   - Builds `dist/societies-radiant-<version>.zip`.

3. Commit and push to `main`. Claude Code and Codex users get the new version when they update the marketplace:

   ```bash
   claude plugin marketplace update artificial-societies
   ```

   ```bash
   codex plugin marketplace upgrade artificial-societies
   ```

4. Upload the ZIP to ChatGPT. Open [Plugins](https://platform.openai.com/plugins), open Radiant, select **Upload plugin to make changes** and choose the ZIP. Each upload starts a new review. After approval, select **Publish plugin**.
5. In [Claude's directory portal](https://claude.ai/directory/manage), check that the plugin shows the new version. If it doesn't, resubmit it.

## Server changes

Tool changes on the Radiant server don't need a plugin release:

- ChatGPT rescans the server every day. To pick up a change at once, open Radiant at [Plugins](https://platform.openai.com/plugins), select **MCPs** and then **Rescan**. New tools stay hidden until they pass the automated checks.
- Claude and Codex read the tool list when they connect.

When the server adds or removes a tool, run `node scripts/sync.mjs --radiant ~/Developer/radiant` to see which README rows to change.

## Known limits

- ChatGPT's portal rejects a package whose `mcp.json` has no `extensions.com.openai.auth` block, but Codex CLI 0.174 ignores any server that has an `extensions` key. So the committed `mcp.json` has no auth block, and the script adds one only to the copy in the ZIP: OAuth with CIMD, plus the authorize and token URLs from `mcpServer` in `plugin.config.json`.
- ChatGPT can't take a server URL change through an update. A new server URL needs a new plugin, or OpenAI support.
