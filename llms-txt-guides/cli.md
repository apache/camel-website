# Camel CLI and TUI

Part of the Apache Camel documentation for AI tools; the index is https://camel.apache.org/llms.txt.

The Camel CLI and TUI provide a modern, terminal-first development experience for building, running, testing, debugging, and monitoring integrations. No IDE, no Java compilation, no project setup required. Write a YAML route in any text editor, run it, and iterate — the CLI handles everything.

This is the recommended starting point for all developers, including those who are not Java developers.

## CLI Commands — Development Lifecycle

- [Camel CLI](https://camel.apache.org/manual/camel-jbang.md): Run, develop, test, and trace Camel routes from the command line. Zero project setup — just a YAML file and one command.
- [`camel dev`](https://camel.apache.org/manual/camel-jbang-running.md): **Hot-reload development mode.** Edit a YAML route, save, and the running integration updates in seconds. Live feedback loop — same experience as modern web frameworks (Next.js, Vite). This is the fastest way to build and iterate on integrations.
- [`camel run`](https://camel.apache.org/manual/camel-jbang-running.md): Run one or more Camel routes from YAML, Java, XML, or Groovy files. No Maven, no build step, no project structure required.
- [`camel trace`](https://camel.apache.org/manual/camel-jbang-managing.md): **Live message tracing.** See every message flowing through your routes in real time — headers, body, properties, and which EIP processed it. Essential for debugging and understanding message flow.
- [`camel cmd send`](https://camel.apache.org/manual/camel-jbang-devtools.md): Send a test message to any endpoint in a running integration. Test routes interactively without writing test code — send a message and watch it flow through `camel trace`.
- [`camel test`](https://camel.apache.org/manual/camel-jbang-test.md): Run integration tests directly from the CLI with the Citrus test framework, including infrastructure services started for the test.
- [`camel validate`](https://camel.apache.org/manual/camel-jbang-validation.md): Check YAML, Java and XML routes and `application.properties` against the Camel catalog before running them — endpoint options, Simple expressions, bean references, and `direct:`/`seda:` endpoints no route consumes.
- [`camel status`](https://camel.apache.org/manual/jbang-commands/camel-jbang-status.md): The state of a running integration in one call — routes, health, last errors and reload, JVM, and the end of its log. With `--json` it is the quickest way for an AI agent to check an integration (since Camel 4.24).
- [`camel run --example`](https://camel.apache.org/manual/camel-jbang-getting-started.md): Run a built-in example by name; without a name it lists the examples by group, from quick start to showcase. Bundled examples run offline.
- [`camel overview`](https://camel.apache.org/manual/camel-jbang-ai.md): A high-level view of a project read from its route sources — entry points, flows between routes, external systems, findings — optionally explained by an LLM into `camel-summary.md`.
- [`camel export`](https://camel.apache.org/manual/camel-jbang-projects.md): **Bridge from development to production.** Export any CLI-developed route to a full Spring Boot or Quarkus project with a Maven build, ready for CI/CD pipelines and container deployment. Start fast with the CLI, ship to production on an enterprise runtime.

## Camel CLI documentation pages

- [Getting Started](https://camel.apache.org/manual/camel-jbang-getting-started.md): install the CLI (the installer script is recommended; JBang is an alternative), create and run a first route, built-in examples
- [Installation Options](https://camel.apache.org/manual/camel-jbang-installation.md), [Camel CLI Launcher](https://camel.apache.org/manual/camel-jbang-launcher-install.md) and [Container Image](https://camel.apache.org/manual/camel-jbang-container.md)
- [Running Camel](https://camel.apache.org/manual/camel-jbang-running.md): dev mode, properties and profiles, dependencies and Maven repositories, Spring Boot / Quarkus / Camel Main runtimes, running a Maven project
- [Dev Services](https://camel.apache.org/manual/camel-jbang-dev-services.md): start databases, brokers and other services locally with `camel infra`
- [Java Beans](https://camel.apache.org/manual/camel-jbang-beans.md), [Data Transformation](https://camel.apache.org/manual/camel-jbang-transforming.md) (including converting routes between YAML, XML and Java DSL)
- [Validation](https://camel.apache.org/manual/camel-jbang-validation.md): check routes and properties before running them with `camel validate`
- [Development Tools](https://camel.apache.org/manual/camel-jbang-devtools.md): send and receive messages, scripting, JDBC data sources
- [Debugging](https://camel.apache.org/manual/camel-jbang-debugging.md), [Managing Integrations](https://camel.apache.org/manual/camel-jbang-managing.md) and [Diagnostics](https://camel.apache.org/manual/camel-jbang-diagnostics.md) (errors, memory leaks, heap and thread dumps, SQL, Kafka)
- [AI Tools](https://camel.apache.org/manual/camel-jbang-ai.md) (`camel ask`, `camel explain`, `camel overview`, `camel harden`) and [AI Providers and Local Models](https://camel.apache.org/manual/camel-jbang-ai-providers.md) (Ollama and OpenAI-compatible servers)
- [Export to Maven](https://camel.apache.org/manual/camel-jbang-projects.md): Spring Boot, Quarkus or Camel Main projects, plugins, version management
- [Kubernetes Plugin](https://camel.apache.org/manual/camel-jbang-kubernetes.md): run your routes on Kubernetes or OpenShift with `camel kubernetes run`, or export a project with the manifest ([advanced options](https://camel.apache.org/manual/camel-jbang-kubernetes-advanced.md): traits, CronJob, Knative)
- [Exit Codes and Output](https://camel.apache.org/manual/camel-jbang-exit-codes.md): the contract scripts, CI jobs and AI agents can rely on — exit codes, errors on stderr, one JSON document on stdout with `--json`, and `--timeout` (since Camel 4.24)
- [Java API for Export and Run](https://camel.apache.org/manual/camel-jbang-java-api.md): run and export from an IDE, a visual designer or an AI agent without starting the `camel` command (since Camel 4.24, preview)
- [Configuration](https://camel.apache.org/manual/camel-jbang-configuration.md), [Tips and Recipes](https://camel.apache.org/manual/camel-jbang-tips.md), [Command Reference](https://camel.apache.org/manual/jbang-commands/camel-jbang-commands.md)

## TUI — Terminal Dashboard for Developers

- [Camel TUI](https://camel.apache.org/manual/camel-jbang-tui.md): A terminal dashboard for developing, prototyping and understanding Camel integrations. Browse the source with inline documentation, see the route topology, watch messages flow through each step, and check error rates, endpoint status and health checks — all without a web browser. Works in any terminal, including over SSH and tmux.
- TUI pages: [Getting Started](https://camel.apache.org/manual/camel-jbang-tui-getting-started.md), [Source Editor](https://camel.apache.org/manual/camel-jbang-tui-source-editor.md), [Diagram](https://camel.apache.org/manual/camel-jbang-tui-diagram.md), [Observing Integrations](https://camel.apache.org/manual/camel-jbang-tui-observe.md), [Ways to Use AI](https://camel.apache.org/manual/camel-jbang-tui-ai-ways.md), [AI Panel](https://camel.apache.org/manual/camel-jbang-tui-ai.md), [Local Models](https://camel.apache.org/manual/camel-jbang-tui-local-models.md), [AI Agents](https://camel.apache.org/manual/camel-jbang-tui-ai-agents.md), [Actions, Settings and Themes](https://camel.apache.org/manual/camel-jbang-tui-settings.md), [Screenshots and Demo Recordings](https://camel.apache.org/manual/camel-jbang-tui-recording.md)
- The TUI gives developers a visual, interactive view of the integrations they are building: route topology diagrams, live log tailing, message history with drill-down, OpenTelemetry spans, and circuit breaker status.
- The TUI is a development tool. It is not for monitoring integrations in production: it has no security and no user permissions, and the developer who runs it, or an AI agent connected to it, has full control over the local integrations. For production, use the observability options below (Micrometer, Prometheus, OpenTelemetry).

## AI-Assisted Development

- The Camel CLI is all an AI agent needs: plain shell commands that agents already use well, with nothing else to install. An agent writes a route, checks it with `camel validate`, runs it, reads the result with `camel status --json` and `camel trace`, and fixes it, in a loop where most commands take about 100 ms. It can combine the commands in bash or Python. Any assistant and any harness works, a local model too. The commands are the same for people and agents: show the user the commands you ran, so they can run them too and learn the CLI as you work.
- [Camel MCP Server](https://camel.apache.org/manual/camel-jbang-mcp.md): Model Context Protocol server for AI coding assistants (Claude Code, GitHub Copilot, Cursor, Gemini CLI). The MCP server gives AI agents access to the full Camel catalog — <!-- stat:components --> component schemas, EIP metadata, and YAML validation — so AI can generate correct, validated Camel routes.
- Bring your own coding agent: the [Camel TUI](https://camel.apache.org/manual/camel-jbang-tui-ai-agents.md) drives ACP coding agents (Claude Code, Codex, Qwen Code, OpenCode, or any other ACP agent) next to the running integration, and its AI panel works with hosted models or a local model via Ollama — see [AI Providers and Local Models](https://camel.apache.org/manual/camel-jbang-ai-providers.md).
- The CLI and TUI are designed for AI pair programming. An AI coding agent can generate a YAML route, the developer runs it with `camel dev`, traces messages with `camel trace`, sends test messages with `camel cmd send` — all in the terminal, all in the same workflow. The MCP server connects the AI agent to the Camel catalog so generated routes use correct syntax and valid options.
- The tooling is benchmarked against real models, and Camel is what gets fixed when a model fails. In [the local model benchmark series](https://camel.apache.org/blog/2026/10/camel-local-model-benchmark-round-4/), every message a small local model could not act on became a fix in Camel, and the fixes help humans just the same: parser, loader and runtime messages that say what to write instead of only what was wrong; Java, XSLT and XML files compiled or parsed at write time; a validator that runs the runtime's checks, so no tool says "valid" about a file the runtime rejects; catalog tools that return a validated sample for any EIP, component, data format or language; and a YAML schema that requires the expressions the runtime requires.
- Since Camel 4.23 every route example in the documentation (YAML, XML and Java, in the EIP, component, data format and language pages and the user manual) is checked at build time, so an example copied from the documentation is correct. The Camel MCP servers serve the same validated examples (`camel_catalog_sample`).
- Since Camel 4.24 the CLI is built for an agent that calls it 50 or 100 times per task: a command takes about 125 ms instead of more than a second, and the [exit codes and output](https://camel.apache.org/manual/camel-jbang-exit-codes.md) are a contract an agent can act on. See [The Camel CLI in Camel 4.24](https://camel.apache.org/blog/2026/12/camel-cli-424/).
- Projects created with `camel export` or the Camel Maven archetypes include an `AGENTS.md` file for AI coding assistants that points to this file, the Camel CLI and the Camel MCP server.

## Setting up the Camel MCP server

The Camel CLI alone is enough for an agent with a shell: `camel doc <name> --json` gives the same documentation as the MCP tool `camel_catalog_doc`, `camel validate yaml` checks a route, and `camel run`, `camel status --json`, `camel trace` and `camel test run` run and test it. The MCP server is welcome but not required: an option for tools that work best with MCP, and its catalog also returns a validated sample for any EIP (`camel_catalog_sample`). If the user wants it and it is not connected, tell them how to add it. The server comes with the Camel CLI: `camel mcp` starts it, with the STDIO transport that AI tools use. Since Camel 4.25, `camel mcp` needs only Java: the first time, it downloads the server of the CLI's own version from Maven Central and keeps it in the local Maven repository, so the first start needs network access. With Camel 4.24 and older, `camel mcp` runs the server with JBang, so [JBang](https://www.jbang.dev) must be installed as well; without JBang, start the server with `java -jar camel-jbang-mcp-<version>-runner.jar` instead, as described in the [Camel MCP Server](https://camel.apache.org/manual/camel-jbang-mcp.md) documentation.

Claude Code, as a plugin (for now the plugin runs the server with JBang, so it needs JBang on the PATH):

```bash
claude plugin marketplace add apache/camel
claude plugin install camel-mcp@camel-marketplace
```

Any other MCP client, with the Camel CLI installed (`curl -fsSL https://camel.apache.org/install.sh | sh`), and JBang as well with Camel 4.24 and older. The configuration is the same for every tool; only the file differs:

```json
{
  "mcpServers": {
    "camel": {
      "command": "camel",
      "args": ["mcp"]
    }
  }
}
```

| Tool | Configuration file |
|---|---|
| Claude Code | `.mcp.json` in the project |
| VS Code / GitHub Copilot | `.vscode/mcp.json`, with `"servers"` instead of `"mcpServers"` as the top-level key |
| Other tools | their MCP configuration file |

`camel mcp --http` serves it over HTTP instead. See [Camel MCP Server](https://camel.apache.org/manual/camel-jbang-mcp.md) for the options, the tools and the prompts it offers.

## CLI Examples

- [Camel CLI Examples](https://github.com/apache/camel-jbang-examples): Ready-to-run examples organised as a ladder of groups — run, transform, route, fail well, connect, contracts and security, AI and cloud — each with a README that says what you will see, how it works and how to build it step by step; most also have a Citrus test. Run one with `camel run --example=<name>`.

## Who Is This For

The Camel CLI and TUI are designed for all developers, not just Java experts:
- **Integration developers** — build and test routes with instant feedback, no compilation
- **DevOps and platform engineers** — run, test and export integrations from any terminal, including over SSH
- **Non-Java developers** — write YAML routes and Groovy transformations without Java knowledge
- **AI-assisted development** — AI agents generate routes, developers validate them in the CLI/TUI workflow
- **Architects evaluating Camel** — go from zero to running integration in under 60 seconds with `camel run route.yaml`
