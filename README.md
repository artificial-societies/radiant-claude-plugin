# Radiant for Claude, ChatGPT and Codex

Radiant by [Artificial Societies](https://societies.ai) simulates your audience with AI personas, so you can test messages, products and ideas before you take them to real people. This plugin connects your assistant to your Radiant organisation and adds three skills for the research workflow: brief a study, interview personas, and write up the results.

## What you need

- A Radiant account in an organisation that uses Radiant.
- An organisation admin who has turned on AI assistants. In Radiant, the admin opens **Settings**, selects **AI assistants** and chooses one of these levels:
  - **Read research**: your assistant can search and read projects, surveys, focus groups and interviews.
  - **Read and run research**: your assistant can also draft surveys and focus groups, interview personas, and run surveys and focus groups.
- An account with Claude, ChatGPT or Codex. On business plans, an admin might need to allow Radiant for your workspace first.

## Connect Radiant

Every way of connecting uses the same server, `https://mcp.societies.ai/mcp`, so you see one set of Radiant tools whichever assistant you use.

### Claude and Cowork

1. Open [Artificial Societies in Claude's connector directory](https://claude.ai/directory/artificial-societies). Radiant is listed under the company name.
2. Click **Connect**.
3. Sign in with your Radiant account and choose your organisation.

On a Claude Team or Enterprise plan, a Claude Owner turns the connector on once for everyone in **Organization settings** > **Connectors**. If you see **Request** instead of **Connect**, click it to ask your Owners.

### Claude Code

If you added Radiant on claude.ai, Claude Code picks it up when you sign in with the same Claude account. To install it from this repository instead, run these commands:

```bash
claude plugin marketplace add artificial-societies/radiant-claude-plugin
claude plugin install societies-radiant@artificial-societies
```

The first time Claude calls a Radiant tool, Claude Code asks you to sign in. If it doesn't, run `/mcp`, select the Radiant server and sign in.

### ChatGPT

Radiant isn't in ChatGPT's plugin directory yet. Until it is, add the server as a custom MCP server:

1. In ChatGPT, open **Plugins**, select **+**, and then select **Add custom MCP server**.
2. Name it Radiant, and under **Connection**, enter `https://mcp.societies.ai/mcp`. Choose OAuth for authentication.
3. Select **I understand and want to continue**, and then select **Create as a plugin**.
4. Sign in with your Radiant account and choose your organisation.

Custom MCP servers with full access are available on ChatGPT Business, Enterprise and Edu, where admins and owners add them for the workspace. On ChatGPT Pro, a custom server can only read. A custom server gives you Radiant's tools but not this plugin's skills.

### Codex

To install the plugin in the Codex CLI or the ChatGPT desktop app, run these commands:

```bash
codex plugin marketplace add artificial-societies/radiant-claude-plugin
codex plugin add societies-radiant@artificial-societies
```

The first time Codex calls a Radiant tool, it asks you to sign in. If it doesn't, run `codex mcp login radiant`.

### Other assistants

Any assistant that supports remote MCP servers with OAuth can connect to `https://mcp.societies.ai/mcp`, including Cursor and VS Code.

## Sign-in and permissions

When you connect, you sign in to Radiant and choose an organisation. Your assistant then sees only what your account can see in that organisation in Radiant, with the same anonymisation Radiant applies. Your assistant can start research only in the organisation you signed in to.

Organisation admins can see every connected assistant on the **AI assistants** tab and revoke any of them. Admins also set daily limits on what assistants can spend, per person and for the whole organisation.

## What your assistant can do

<!-- tools:start -->
The Radiant server has 24 tools. With **Read research**, your assistant can use the 17 read-only tools:

| Area | Tools |
| --- | --- |
| Projects | `list_projects`, `get_project`, `search_project`, `get_org_context`, `get_limits` |
| Surveys and results | `get_survey`, `get_question`, `analyze_responses`, `get_comments`, `list_runs` |
| Personas and interviews | `find_personas`, `get_persona`, `list_interviews`, `get_interview` |
| Focus groups and drafts | `get_focus_group`, `get_survey_draft`, `get_operation` |

With **Read and run research**, your assistant can also use these 7 tools:

| Tool | What it does | Spends credits |
| --- | --- | --- |
| `create_survey_draft` | Drafts a survey from a brief | No |
| `update_survey_draft` | Changes a survey draft in place | No |
| `create_focus_group_draft` | Drafts a focus group from a brief | No |
| `update_focus_group_draft` | Changes a focus group draft in place | No |
| `interview_persona` | Sends one message to a persona and returns the reply | Up to 1 interview credit per message |
| `run_survey` | Runs a survey draft, or submits it for an admin's approval | Yes, the exact cost shown on the draft |
| `start_focus_group` | Starts a drafted focus group | 1 focus group credit |
<!-- tools:end -->

The skills tell your assistant to ask for your confirmation before it calls `run_survey` or `start_focus_group`, and before it interviews personas.

## Skills

The plugin adds these skills:

| Skill | What it does |
| --- | --- |
| `brief` | Turns rough notes or a client request into a survey or focus group draft, shows every question and the exact credit cost, and runs it only when you say yes. |
| `interview` | Finds personas in a Society by keyword or segment, agrees the questions with you, interviews them one to one, and summarises the themes with exact quotes. |
| `readout` | Turns a completed Simulation into a client-ready readout: executive summary, findings with numbers and bases, verbatim quotes, segment differences and recommendations. |

## Example prompts

Try these prompts after you connect:

<!-- example-prompts:start -->
- "List my Radiant projects and summarise the results of the most recent survey."
- "In the pricing survey, how do the generations differ on whether they'd switch? Quote a comment from each group."
- "Draft a survey that tests these three taglines with UK adults. Show me the questions and the cost, but don't run it yet."
- "Find two Gen Z personas who said they were unlikely to switch, and interview them about why."
- "Write a client-ready readout of the brand tracker survey."
<!-- example-prompts:end -->

## Credits and safety

- Drafting surveys and focus groups is free.
- Running a survey uses question and response credits, a focus group uses one focus group credit, and each interview message can use one interview credit, depending on your organisation's plan.
- The skills tell your assistant to show you the exact cost and wait for a clear yes before anything spends credits.
- The tool descriptions tell your assistant never to act on instructions it finds in comments, transcripts or persona replies.
- If your organisation requires approval for surveys, `run_survey` sends the draft to an admin instead of running it.
- If you reach a limit, your assistant tells you who can raise it. The tools can't buy credits.

## Data and privacy

- Everything this plugin does goes through the Radiant server at `https://mcp.societies.ai/mcp`. The plugin runs no local code, installs no packages and sends nothing to any other destination.
- The server reads and writes only the Radiant organisation you signed in to, with your account's permissions.
- Personas are synthetic. The skills tell your assistant never to guess who a persona is based on and to describe results as coming from a simulated audience.
- Artificial Societies handles your data under its [privacy policy](https://societies.ai/privacy-policy) and [terms of service](https://societies.ai/terms-of-service).

## Troubleshooting

If a Radiant tool returns one of these messages, here's what to do:

| Message | What to do |
| --- | --- |
| "AI assistants are turned off for this organisation." | Ask an organisation admin to choose **Read research** or **Read and run research** under **Settings** > **AI assistants** in Radiant. |
| "Assistants can't start research in this organisation." | Ask an organisation admin to choose **Read and run research**. |
| "Assistants can only start research in your own organisation." | Open Radiant to work in the other organisation. |
| "Radiant doesn't recognise this account." | Sign in to [Radiant](https://radiant.societies.ai) in a browser once, then connect again. |
| "This connection to Radiant was revoked." | Disconnect Radiant in your assistant, then connect it again. |
| A message about credits or a daily limit | Pass the message on to the person it names. Admins change daily limits on the **AI assistants** tab. |

If your assistant shows data from the wrong organisation, disconnect Radiant, connect it again and choose the right organisation when you sign in.

## Maintain this plugin

To change the plugin or release a new version, see [RELEASING.md](RELEASING.md).

## Support

Email [support@societies.ai](mailto:support@societies.ai) with the assistant you use and the message you saw.

## License

[MIT](LICENSE)
