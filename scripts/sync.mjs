#!/usr/bin/env node
import { execFileSync, spawnSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const CONFIG_PATH = join(ROOT, "plugin.config.json");
const PLUGIN_SCHEMA = "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json";
const MCP_SCHEMA = "https://agent-plugins.org/schemas/1.0.0/mcp.schema.json";
const EXAMPLES_START = "<!-- example-prompts:start -->";
const EXAMPLES_END = "<!-- example-prompts:end -->";
const TOOLS_START = "<!-- tools:start -->";
const TOOLS_END = "<!-- tools:end -->";
const OPENAI_PACKAGE = ["plugin.json", "mcp.json", "skills", "assets", "README.md", "LICENSE"];
const OPENAI_CATEGORIES = [
  "Productivity",
  "Creativity",
  "Developer Tools",
  "Business & Operations",
  "Data & Analytics",
  "Communication",
  "Education & Research",
  "Security",
  "Finance",
  "Healthcare",
  "Travel",
  "Entertainment",
  "Other",
];
const DEFAULT_PROMPTS = 3;
const USAGE = "Usage: node scripts/sync.mjs [--check] [--bump patch|minor|major] [--radiant <path to radiant checkout>]";

const args = parseArgs(process.argv.slice(2));
const problems = [];
const warnings = [];
const changed = [];

const config = readJson(CONFIG_PATH);
if (args.bump) {
  config.version = bumpVersion(config.version, args.bump);
  writeFileSync(CONFIG_PATH, `${JSON.stringify(config, null, 2)}\n`);
  console.log(`Version is now ${config.version}`);
}

for (const [path, value] of generatedJson(config)) emit(path, `${JSON.stringify(value, null, 2)}\n`);
emit("README.md", withExamplePrompts(readText("README.md"), config.examplePrompts));

checkConfig(config);
checkLogo(config.logo);
checkSkills(config.name);
const serverTools = args.radiant ? readServerTools(resolve(args.radiant)) : null;
if (serverTools) {
  checkToolTables(serverTools);
  checkTestCaseTools(config, serverTools);
}

if (args.check) {
  for (const path of changed) problems.push(`${path} is out of date: run node scripts/sync.mjs`);
} else {
  for (const path of changed) console.log(`Updated ${path}`);
  if (!problems.length) {
    runClaudeValidator();
    runCodexInstallCheck(config);
  }
  if (!problems.length) buildOpenAiZip(config);
}

for (const warning of warnings) console.warn(`Warning: ${warning}`);
if (problems.length) {
  console.error(`\n${problems.length} problem${problems.length === 1 ? "" : "s"}:`);
  for (const problem of problems) console.error(`- ${problem}`);
  process.exit(1);
}
console.log(args.check ? "Everything is in sync." : `\nRadiant plugin ${config.version} is in sync.`);

function parseArgs(argv) {
  const parsed = { check: false, bump: null, radiant: null };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--check") parsed.check = true;
    else if (arg === "--bump") parsed.bump = argv[++i];
    else if (arg === "--radiant") parsed.radiant = argv[++i];
    else fail(`Unknown argument: ${arg}`);
  }
  if (parsed.bump && !["patch", "minor", "major"].includes(parsed.bump)) fail("--bump takes patch, minor or major");
  if (parsed.check && parsed.bump) fail("--check and --bump can't be used together");
  if (argv.includes("--radiant") && !parsed.radiant) fail("--radiant needs the path to a radiant checkout");
  return parsed;
}

function fail(message) {
  console.error(`${message}\n${USAGE}`);
  process.exit(2);
}

function bumpVersion(version, part) {
  const [major, minor, patch] = version.split(".").map(Number);
  if (part === "major") return `${major + 1}.0.0`;
  if (part === "minor") return `${major}.${minor + 1}.0`;
  return `${major}.${minor}.${patch + 1}`;
}

function generatedJson(c) {
  return [
    [".claude-plugin/plugin.json", claudePlugin(c)],
    [".claude-plugin/marketplace.json", claudeMarketplace(c)],
    [".mcp.json", { mcpServers: { [c.mcpServer.key]: { type: "http", url: c.mcpServer.url } } }],
    ["plugin.json", openAiPlugin(c)],
    ["mcp.json", openAiMcp(c)],
    [".agents/plugins/marketplace.json", codexMarketplace(c)],
  ];
}

function claudePlugin(c) {
  return {
    name: c.name,
    displayName: c.displayName,
    version: c.version,
    description: c.description,
    author: c.author,
    homepage: c.documentationUrl,
    repository: c.repository,
    license: c.license,
    keywords: c.keywords,
    icon: c.logo,
    documentationUrl: c.documentationUrl,
    supportUrl: c.supportUrl,
    privacyPolicyUrl: c.privacyPolicyUrl,
    termsOfServiceUrl: c.termsOfServiceUrl,
  };
}

function claudeMarketplace(c) {
  return {
    name: c.marketplace.name,
    description: c.marketplace.description,
    owner: { name: c.author.name, url: c.author.url },
    plugins: [{ name: c.name, source: "./", description: c.marketplace.pluginDescription }],
  };
}

function openAiPlugin(c) {
  const { openai } = c;
  const review = {
    test_cases: openai.testCases,
    commerce: false,
    commerce_description: openai.commerceDescription,
  };
  if (openai.demoRecordingUrl) review.demo_recording_url = openai.demoRecordingUrl;
  return {
    $schema: PLUGIN_SCHEMA,
    name: c.name,
    version: c.version,
    description: c.description,
    author: c.author,
    homepage: c.websiteUrl,
    repository: c.repository,
    license: c.license,
    keywords: c.keywords,
    extensions: {
      "com.openai": {
        interface: {
          displayName: c.displayName,
          shortDescription: c.shortDescription,
          longDescription: c.longDescription,
          developerName: c.author.name,
          category: openai.category,
          capabilities: openai.capabilities,
          websiteURL: c.websiteUrl,
          supportURL: c.supportUrl,
          privacyPolicyURL: c.privacyPolicyUrl,
          termsOfServiceURL: c.termsOfServiceUrl,
          defaultPrompt: c.examplePrompts.slice(0, DEFAULT_PROMPTS),
          composerIcon: c.logo,
          logo: c.logo,
        },
        review,
        publication: { release_notes: openai.releaseNotes },
      },
    },
  };
}

function openAiMcp(c, auth = null) {
  const server = { type: "streamable-http", url: c.mcpServer.url };
  if (auth) server.extensions = { "com.openai": { auth } };
  return { $schema: MCP_SCHEMA, mcpServers: { [c.mcpServer.key]: server } };
}

function codexMarketplace(c) {
  return {
    name: c.marketplace.name,
    interface: { displayName: c.marketplace.displayName },
    plugins: [
      {
        name: c.name,
        source: { source: "local", path: "./" },
        policy: { installation: "AVAILABLE", authentication: "ON_INSTALL" },
        category: c.openai.category,
      },
    ],
  };
}

function withExamplePrompts(readme, prompts) {
  const start = readme.indexOf(EXAMPLES_START);
  const end = readme.indexOf(EXAMPLES_END);
  if (start === -1 || end === -1) {
    problems.push(`README.md needs ${EXAMPLES_START} and ${EXAMPLES_END} around the example prompts`);
    return readme;
  }
  const list = prompts.map((prompt) => `- "${prompt}"`).join("\n");
  return `${readme.slice(0, start + EXAMPLES_START.length)}\n${list}\n${readme.slice(end)}`;
}

function checkConfig(c) {
  const maxLength = (label, value, max) => {
    if (typeof value !== "string" || !value.trim()) problems.push(`${label} is empty`);
    else if (value.length > max) problems.push(`${label} is ${value.length} characters; the limit is ${max}`);
  };
  if (!/^(?!.*(?:--|\.\.))[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?$/.test(c.name) || c.name.length > 64) {
    problems.push("name must be kebab-case and at most 64 characters");
  }
  if (!/^\d+\.\d+\.\d+$/.test(c.version)) problems.push("version must look like 1.2.3");
  maxLength("displayName", c.displayName, 30);
  maxLength("shortDescription", c.shortDescription, 30);
  maxLength("description", c.description, 1024);
  maxLength("longDescription", c.longDescription, 4000);
  maxLength("author.name", c.author.name, 80);
  if (c.keywords.length > 25) problems.push("keywords has more than 25 entries");
  for (const key of ["websiteUrl", "documentationUrl", "supportUrl", "privacyPolicyUrl", "termsOfServiceUrl"]) {
    if (!/^https:\/\//.test(c[key] ?? "")) problems.push(`${key} must be an HTTPS URL`);
  }
  for (const key of ["url", "authorizationUrl", "tokenUrl"]) {
    if (!/^https:\/\//.test(c.mcpServer[key] ?? "")) problems.push(`mcpServer.${key} must be an HTTPS URL`);
  }

  const prompts = c.examplePrompts.slice(0, DEFAULT_PROMPTS);
  if (new Set(prompts).size !== prompts.length) problems.push(`The first ${DEFAULT_PROMPTS} examplePrompts must be different`);
  prompts.forEach((prompt, i) => maxLength(`examplePrompts[${i}]`, prompt, 128));

  const { openai } = c;
  if (!OPENAI_CATEGORIES.includes(openai.category)) {
    problems.push(`openai.category must be one of: ${OPENAI_CATEGORIES.join(", ")}`);
  }
  if (openai.capabilities.length > 20) problems.push("openai.capabilities has more than 20 entries");
  openai.capabilities.forEach((label, i) => maxLength(`openai.capabilities[${i}]`, label, 120));
  maxLength("openai.releaseNotes", openai.releaseNotes, 4000);

  const { positive = [], negative = [] } = openai.testCases ?? {};
  if (positive.length !== 5) problems.push(`openai.testCases needs exactly 5 positive cases; it has ${positive.length}`);
  if (negative.length !== 3) problems.push(`openai.testCases needs exactly 3 negative cases; it has ${negative.length}`);
  positive.forEach((test, i) => {
    for (const field of ["description", "prompt", "tools_triggered", "expected_behavior"]) {
      if (!test[field]?.trim()) problems.push(`openai.testCases.positive[${i}] has no ${field}`);
    }
  });
  negative.forEach((test, i) => {
    for (const field of ["description", "prompt"]) {
      if (!test[field]?.trim()) problems.push(`openai.testCases.negative[${i}] has no ${field}`);
    }
  });
  if (!openai.demoRecordingUrl) {
    warnings.push("openai.demoRecordingUrl is empty. ChatGPT review needs a video walkthrough URL before you submit.");
  }
}

function checkLogo(path) {
  const full = join(ROOT, path);
  if (!existsSync(full)) {
    problems.push(`The logo ${path} doesn't exist`);
    return;
  }
  const bytes = readFileSync(full);
  if (bytes.toString("ascii", 1, 4) !== "PNG") {
    problems.push(`The logo ${path} must be a PNG`);
    return;
  }
  const width = bytes.readUInt32BE(16);
  const height = bytes.readUInt32BE(20);
  if (width !== height || width < 48 || width > 4096) {
    problems.push(`The logo ${path} is ${width}×${height}; it must be square, from 48 to 4096 pixels`);
  }
  if (statSync(full).size > 5 * 1024 * 1024) problems.push(`The logo ${path} is over 5 MiB`);
}

function checkSkills(pluginName) {
  const dir = join(ROOT, "skills");
  for (const name of readdirSync(dir)) {
    const path = join(dir, name, "SKILL.md");
    if (!existsSync(path)) continue;
    const label = `skills/${name}/SKILL.md`;
    const text = readFileSync(path, "utf8");
    const match = text.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
    if (!match) {
      problems.push(`${label} has no frontmatter`);
      continue;
    }
    const field = (key) => match[1].match(new RegExp(`^${key}:\\s*(.+)$`, "m"))?.[1].trim();
    if (field("name") !== name) problems.push(`${label}: name must be "${name}"`);
    const description = field("description");
    if (!description) problems.push(`${label} has no description`);
    else if (description.length > 1024) problems.push(`${label}: description is over 1,024 characters`);
    if (!match[2].trim()) problems.push(`${label} has no instructions`);
    if (`${pluginName}:${name}`.length > 64) problems.push(`${pluginName}:${name} is over 64 characters`);
    if (/\b(claude|anthropic|cowork)\b/i.test(text)) {
      problems.push(`${label} names an assistant; ChatGPT review needs neutral wording, such as "the assistant"`);
    }
  }
}

function readServerTools(radiantPath) {
  const registryPath = join(radiantPath, "src/api/routes/mcp/tools/index.ts");
  if (!existsSync(registryPath)) {
    problems.push(`No Radiant tool registry at ${registryPath}`);
    return null;
  }
  const source = readFileSync(registryPath, "utf8");
  const files = new Map([...source.matchAll(/import \{ (\w+) \} from "\.\/([\w-]+)";/g)].map((m) => [m[1], m[2]]));
  const list = source.match(/MCP_TOOLS[^=]*=\s*\[([\s\S]*?)\];/)?.[1] ?? "";
  return [...list.matchAll(/\b([A-Z_]+)\b/g)].map(([, constant]) => {
    const file = readFileSync(join(dirname(registryPath), `${files.get(constant)}.ts`), "utf8");
    const spec = file.slice(file.indexOf(`export const ${constant}`));
    return { name: spec.match(/\bname:\s*"([^"]+)"/)?.[1], action: /^\s{2}action:/m.test(spec) };
  });
}

function checkToolTables(server) {
  const readme = readText("README.md");
  const start = readme.indexOf(TOOLS_START);
  const end = readme.indexOf(TOOLS_END);
  if (start === -1 || end === -1) {
    problems.push(`README.md needs ${TOOLS_START} and ${TOOLS_END} around the tool tables`);
    return;
  }
  const section = readme.slice(start, end);
  const tables = section.split(/\n\s*\n/).filter((block) => block.trim().startsWith("|"));
  const [listedRead = [], listedRun = []] = tables.map((table) =>
    [...table.matchAll(/`([a-z]+(?:_[a-z]+)+)`/g)].map((m) => m[1]),
  );
  const serverRead = server.filter((tool) => !tool.action).map((tool) => tool.name);
  const serverRun = server.filter((tool) => tool.action).map((tool) => tool.name);
  compareTools("read-only", listedRead, serverRead);
  compareTools("run", listedRun, serverRun);
  for (const phrase of [
    `has ${server.length} tools`,
    `${serverRead.length} read-only tools`,
    `these ${serverRun.length} tools`,
  ]) {
    if (!section.includes(phrase)) problems.push(`README.md's tool section should say "${phrase}"`);
  }
}

function compareTools(label, listed, actual) {
  for (const name of actual) {
    if (!listed.includes(name)) problems.push(`README.md doesn't list the ${label} tool ${name}`);
  }
  for (const name of listed) {
    if (!actual.includes(name)) problems.push(`README.md lists ${name} as a ${label} tool, but the server doesn't`);
  }
}

function checkTestCaseTools(c, server) {
  const names = new Set(server.map((tool) => tool.name));
  c.openai.testCases.positive.forEach((test, i) => {
    for (const tool of test.tools_triggered.split(",").map((t) => t.trim())) {
      if (!names.has(tool)) problems.push(`openai.testCases.positive[${i}] names ${tool}, which the server doesn't have`);
    }
  });
}

function runClaudeValidator() {
  if (!onPath("claude")) {
    warnings.push("Skipped the Claude validator because the claude CLI isn't installed");
    return;
  }
  const result = spawnSync("claude", ["plugin", "validate", "--strict", ROOT], { encoding: "utf8" });
  if (result.status !== 0) problems.push(`claude plugin validate --strict failed:\n${result.stdout}${result.stderr}`);
  else console.log("Claude plugin validator passed");
}

function runCodexInstallCheck(c) {
  if (!onPath("codex")) {
    warnings.push("Skipped the Codex install check because the codex CLI isn't installed");
    return;
  }
  const home = mkdtempSync(join(tmpdir(), "radiant-codex-"));
  const env = { ...process.env, CODEX_HOME: home };
  try {
    const steps = [
      ["plugin", "marketplace", "add", ROOT],
      ["plugin", "add", `${c.name}@${c.marketplace.name}`],
      ["mcp", "list"],
    ];
    for (const step of steps) {
      const result = spawnSync("codex", step, { encoding: "utf8", env });
      if (result.status !== 0) {
        problems.push(`codex ${step.join(" ")} failed:\n${result.stdout}${result.stderr}`);
        return;
      }
      if (step[0] === "mcp" && !result.stdout.includes(c.mcpServer.url)) {
        problems.push(`Codex installed the plugin but didn't register ${c.mcpServer.url}`);
        return;
      }
    }
    console.log("Codex install check passed");
  } finally {
    rmSync(home, { recursive: true, force: true });
  }
}

function buildOpenAiZip(c) {
  if (!onPath("zip")) {
    problems.push("Install zip to build the ChatGPT package");
    return;
  }
  const dist = join(ROOT, "dist");
  mkdirSync(dist, { recursive: true });
  const name = `${c.name}-${c.version}.zip`;
  rmSync(join(dist, name), { force: true });
  const stage = mkdtempSync(join(tmpdir(), "radiant-openai-"));
  try {
    const entries = OPENAI_PACKAGE.filter((entry) => existsSync(join(ROOT, entry)));
    for (const entry of entries) cpSync(join(ROOT, entry), join(stage, entry), { recursive: true });
    const mcp = openAiMcp(c, {
      type: "oauth",
      client: { mode: "cimd" },
      authorizationUrl: c.mcpServer.authorizationUrl,
      tokenUrl: c.mcpServer.tokenUrl,
    });
    writeFileSync(join(stage, "mcp.json"), `${JSON.stringify(mcp, null, 2)}\n`);
    execFileSync("zip", ["-q", "-X", "-r", join(dist, name), ...entries, "-x", "*.DS_Store"], { cwd: stage });
  } finally {
    rmSync(stage, { recursive: true, force: true });
  }
  console.log(`Built the ChatGPT package: dist/${name}`);
}

function emit(path, content) {
  const full = join(ROOT, path);
  const current = existsSync(full) ? readFileSync(full, "utf8") : null;
  if (current === content) return;
  changed.push(path);
  if (args.check) return;
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, content);
}

function onPath(command) {
  return spawnSync("sh", ["-c", `command -v ${command}`]).status === 0;
}

function readJson(path) {
  return JSON.parse(readFileSync(path, "utf8"));
}

function readText(path) {
  return readFileSync(join(ROOT, path), "utf8");
}
