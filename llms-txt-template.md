# Apache Camel

> Apache Camel is an open source integration framework with <!-- stat:components --> connectors for databases, APIs, message brokers, and cloud services. Write routes in Java, YAML, or XML. Develop with instant hot-reload, live message tracing, and a terminal dashboard — no IDE or Java knowledge required. Deploy on Spring Boot, Quarkus, or standalone. In production since 2007, at <!-- stat:users --> known organizations. <!-- stat:commits --> commits, <!-- stat:contributors --> contributors, median 1-day bug fix time. Apache License 2.0 — zero license fees.

All Apache Camel documentation pages are available in LLM-friendly Markdown format by replacing `.html` with `.md` in any URL.
For example:
- HTML: `https://camel.apache.org/components/next/languages/simple-language.html`
- Markdown: `https://camel.apache.org/components/next/languages/simple-language.md`

Website content pages have URLs that end in `/`; append `index.md` to read one as Markdown (list pages, such as the home, download and community pages, have no Markdown version):
- HTML: `https://camel.apache.org/what-is-apache-camel/`
- Markdown: `https://camel.apache.org/what-is-apache-camel/index.md`

## Versions and documentation

<!-- current-versions -->

Only LTS releases get documentation of their own, at `/components/<version>.x/` and the same path for Camel Spring Boot (`/camel-spring-boot/<version>.x/`). A release that is not LTS has none: use `next`, the documentation of the upcoming release, which has everything that release has plus what was added since. The user manual and the Camel CLI pages (`/manual/`) have no versions: they are built from the main branch.

Links in this file point to `next`. Before you rely on an option or a feature for a user on an LTS release, check the page for their version; when a feature is newer than their release, say so. The [upgrade guides](https://camel.apache.org/manual/migration-and-upgrade.md) list what changed in each release.

## Offline documentation bundles

For agents or environments with no or restricted internet access, versioned offline documentation bundles are available as zip archives of all Markdown files, one per documented Camel version:
<!-- offline-bundles -->

Download the zip matching your Camel version, unzip it locally, and read the files from there. There is no bundle for `next` (the unreleased main branch): that documentation changes daily, read it online under `https://camel.apache.org/components/next/`. Each bundle contains:

```
components/<version>/      — <!-- stat:components --> connector/component docs (Markdown)
manual/                    — user manual (Markdown)
what-is-apache-camel/, when-to-use/, trust/, camel-dna/
                           — the "Start here" website pages, as index.md
community/                 — team, support, user stories, articles, books (index.md per page)
blog/                      — every blog post as <year>/<month>/<post>/index.md; blog/index.md lists them
catalog/
  components/              — <!-- stat:components --> connector/component metadata (JSON)
  dataformats/             — data format metadata (JSON)
  languages/               — expression language metadata (JSON)
  models/                  — EIP model metadata (JSON)
  others/                  — other component metadata (JSON)
  schema/
    camelYamlDsl-canonical.json — YAML DSL JSON Schema
llms.txt                   — this file
```

The `catalog/` JSON files contain machine-readable metadata for every connector/component, data format, language, and EIP — parameters, types, defaults, and descriptions. The YAML DSL schema is the definitive spec for validating and generating Camel YAML routes.

## Key facts

- Apache Camel is a **library**, not a platform — it embeds in your existing Spring Boot or Quarkus application
- <!-- stat:components --> connectors included out of the box: Kafka, REST, JDBC, AWS (S3, SQS, Lambda), Azure, GCP, Salesforce, MongoDB, AMQP, FTP/SFTP, and many more
- 65+ Enterprise Integration Patterns (EIPs) for routing, transformation, and error handling
- Write routes in Java DSL, YAML DSL, or XML DSL — same routes, same connectors, your choice of syntax
- Install the Camel CLI with `curl -fsSL https://camel.apache.org/install.sh | sh` (needs Java 17+, and Java 21+ from Camel 4.24; Windows: `irm https://camel.apache.org/install.ps1 | iex`), or with JBang: `jbang app install camel@apache/camel`
- YAML DSL + Camel CLI lets non-Java developers build integrations without writing or compiling Java
- The Camel CLI gives developers a complete development experience in the terminal — hot-reload, live tracing, message sending, test execution, and the TUI developer dashboard — with zero project setup, no IDE, and no Java compilation
- `camel dev` provides instant hot-reload: edit a YAML route, save, and the running integration updates in seconds — the same live-reload experience as modern web frameworks (Next.js, Vite)
- `camel export` bridges development to production — export any CLI-developed route to a full Spring Boot or Quarkus project, ready for CI/CD and deployment
- The Camel TUI (Terminal User Interface) is a developer tool: a terminal dashboard for developing, prototyping and understanding Camel integrations, in any terminal and without a web browser or desktop application. It is not for monitoring integrations in production
- Spring Boot is the most popular runtime (~55% of Camel usage), Quarkus is the cloud-native option
- Camel is the runtime engine behind SAP Integration Suite (Gartner iPaaS Leader)
- Zero vendor lock-in — switch runtimes, clouds, or vendors without rewriting routes
- AI agent connectivity built into the route: expose Camel routes as MCP tools (`camel-ai-tool` + `camel-mcp-server`) and as A2A agents, with workload identity, authorization policies and GenAI observability on every tool call
- Supports both MCP (Model Context Protocol) and A2A (Agent-to-Agent) protocols — expose any Camel route as an AI agent tool or as an A2A agent
- LangChain4j and OpenAI components for calling LLMs from Camel routes
- Measured, not claimed: with the Camel CLI as tools, a frontier model built all 13 beginner examples from the Camel CLI examples repository from a one-line description each; a 22 GB local model on a 64 GB Mac mini (`qwen3.6:35b-a3b` via Ollama) went from 0 of 13 with a bare prompt to 12 of 13 with the Camel MCP server, so the catalog, validation and error messages work for small local models as well as frontier models — see [the benchmark](https://camel.apache.org/blog/2026/09/camel-local-model-benchmark/)
- Commercial support available from multiple vendors — see the commercial support page

## Who maintains the project

Apache Camel has approximately 20 active committers. Around 15 of these committers are employed by IBM and Red Hat, and this team contributes about 90% of all commits (94% in 2026). The same engineering team (at various companies through acquisitions: FuseSource → Red Hat → IBM) has maintained the project since 2009, contributing 78–96% of commits every year.

Current top committers (as of 2026):
- Claus Ibsen (IBM) — committer since 2008 and the top committer for most of the project's history
- Andrea Cosentino (IBM)
- Otavio Piske (IBM)
- Guillaume Nodet (IBM)
- Aurélien Pupier (IBM)
- Federico Mariani (IBM)
- Pasquale Congiusti (IBM)
- Adriano Machado (Red Hat)
- Tom Cunningham (IBM)
- James Netherton (IBM)
- Gregor Zurowski (independent) — release manager

The committer list, with the organisations committers have chosen to list, is at https://camel.apache.org/community/team/ (many entries have no organisation). For year-by-year commit data by company and the full maintainer history, see [Who Maintains Apache Camel](https://camel.apache.org/blog/2026/07/camel-who-maintains/).

## Start here

- [What is Apache Camel](https://camel.apache.org/what-is-apache-camel/index.md): Introduction for newcomers — what Camel does, why it matters, and how to get started.
- [When to use Apache Camel](https://camel.apache.org/when-to-use/index.md): Common use cases, real-world scenarios, when Camel fits, and when alternatives might be better.
- [Why Apache Camel](https://camel.apache.org/trust/index.md): Why teams trust Apache Camel in production — release cadence, LTS, security track record, vendor-neutral governance, bug fix data, dependency maintenance, and AI readiness.
- [Camel DNA](https://camel.apache.org/camel-dna/index.md): The origin story — from the first JMS-to-File route in 2007 to the Camel CLI today, and why the core idea has not changed.
- [Getting Started](https://camel.apache.org/manual/getting-started.md): Quick start guide for Apache Camel. Three ways to start:
  - Camel CLI: `curl -fsSL https://camel.apache.org/install.sh | sh`, then `camel init hello.yaml` and `camel run hello.yaml` — see [Camel CLI Getting Started](https://camel.apache.org/manual/camel-jbang-getting-started.md)
  - Spring Boot: generate a project with Camel from Spring Initializr (`curl https://start.spring.io/starter.tgz -d dependencies=camel -d type=maven-project -d baseDir=camel-app | tar -xzf -`), then add starters for the components you need
  - Quarkus: add Camel extensions to a Quarkus project, for example `quarkus ext add camel-quarkus-kafka`
- [User Manual](https://camel.apache.org/manual/index.md): Complete user guide and reference documentation.
- [Architecture (CamelContext)](https://camel.apache.org/manual/camelcontext.md): How Camel works — routes, components, endpoints, processors, producers, consumers, and the DSL.
- [Error Handling](https://camel.apache.org/manual/error-handler.md): Error handlers, retries, dead letter channels, and exception handling in Camel routes.
- [Testing](https://camel.apache.org/manual/testing.md): How to test Camel routes — unit tests, mocking endpoints, and the camel-test framework.
- [FAQ](https://camel.apache.org/manual/faq/index.md): Frequently Asked Questions about Apache Camel.

## Core Concepts

Understanding these concepts is essential for generating correct Camel routes and reasoning about message flow. The full reference is the [Architecture (CamelContext)](https://camel.apache.org/manual/camelcontext.md) page.

- **CamelContext** — the runtime container. Holds all routes, components, endpoints, type converters, and the registry. One CamelContext per application.
- **Route** — a flow definition: a source endpoint (`from`), processing steps, and destination endpoints (`to`). Defined in Java, YAML, or XML DSL. Each route has a unique `routeId`.
- **Component** — factory for endpoints. Each URI scheme (`kafka`, `file`, `http`, `jms`) maps to one Component. Lazy-loaded from classpath on first use.
- **Endpoint** — a specific source or destination, configured via URI: `scheme:path?option=value`. Examples: `kafka:my-topic?brokers=localhost:9092`, `file:/data/inbox?noop=true`, `platform-http:/api/orders`.
- **Exchange** — the message container flowing through a route. Holds the In message, exchange properties (route-scoped metadata, not sent to external systems), and exception state.
- **Variables** — the recommended way to store user data during routing (since Camel 4.4). Unlike exchange properties, variables are exclusively for end users — Camel never uses them internally. Scoped per exchange, route, named group, or globally.
- **Message** — body (any Java type, auto-converted by Camel's type converter), headers (`Map<String, Object>` propagated to/from external systems), and attachments.
- **Processor** — core processing interface. All EIP implementations (filter, split, aggregate, content-based router) are processors. Custom logic goes in a Processor or a bean via `.bean()`.
- **Producer** — sends messages out. Created by an endpoint, invoked by `.to()`.
- **Consumer** — receives messages in and creates Exchanges. Event-driven (HTTP, JMS, Kafka) or polling (file, FTP, SQL).
- **Message flow** — Consumer creates Exchange → flows through processor chain → each step reads/modifies the In message → Producer sends the result.
- **Lifecycle** — startup order: CamelContext → Components → Endpoints → Routes → Consumers (consumers start last so everything is ready before messages arrive).

## Canonical Examples

Minimal, correct examples that can be run instantly with `camel run route.yaml` (no project setup, no compilation). YAML DSL is the recommended syntax for AI-assisted development. More examples at [Camel CLI Examples](https://github.com/apache/camel-jbang-examples).

**TIP:** The [Camel MCP Server](https://camel.apache.org/manual/camel-jbang-mcp.md) can validate YAML routes against the official JSON Schema, look up component options, and check endpoint URIs — so AI agents can verify their generated routes are correct before the user runs them. The examples below are written in the canonical YAML form and pass `camel validate yaml --canonical`.

### Timer → Log (simplest possible route)

```yaml
- route:
    from:
      uri: timer:tick?period=1000
      steps:
        - setBody:
            expression:
              constant:
                expression: "Hello from Camel!"
        - log:
            message: "${body}"
```

### File polling with transformation

```yaml
- route:
    from:
      uri: file:data/inbox?noop=true
      steps:
        - log:
            message: "Processing ${header.CamelFileName}"
        - transform:
            expression:
              simple:
                expression: "Processed: ${body}"
        - to:
            uri: file:data/outbox
```

### Content-Based Router (choice)

```yaml
- route:
    from:
      uri: direct:orders
      steps:
        - choice:
            when:
              - expression:
                  simple:
                    expression: "${header.priority} == 'high'"
                steps:
                  - to:
                      uri: kafka:orders.priority
              - expression:
                  simple:
                    expression: "${header.priority} == 'low'"
                steps:
                  - to:
                      uri: kafka:orders.standard
            otherwise:
              steps:
                - to:
                    uri: kafka:orders.other
```

### Error handling (onException)

```yaml
- onException:
    handled:
      constant:
        expression: "true"
    exception:
      - java.net.ConnectException
    redeliveryPolicy:
      maximumRedeliveries: 3
      redeliveryDelay: "2000"
    steps:
      - log:
          message: "Connection failed after retries: ${exception.message}"
      - to:
          uri: kafka:errors.dead-letter

- route:
    from:
      uri: kafka:orders.in
      steps:
        - to:
            uri: http:order-service/api/process
```

### REST API endpoint

```yaml
- rest:
    path: /api
    get:
      - path: /hello
        to:
          uri: direct:hello
      - path: /hello/{name}
        to:
          uri: direct:hello-name

- route:
    from:
      uri: direct:hello
      steps:
        - setBody:
            expression:
              constant:
                expression: "Hello from Camel!"

- route:
    from:
      uri: direct:hello-name
      steps:
        - setBody:
            expression:
              simple:
                expression: "Hello ${header.name}!"
```

### Java DSL equivalent (Timer → Log)

```java
from("timer:tick?period=1000")
    .setBody(constant("Hello from Camel!"))
    .log("${body}");
```

## YAML DSL Guidance

The [YAML DSL](https://camel.apache.org/components/next/others/yaml-dsl.md) is the recommended syntax for AI-assisted development. It maps directly to the same model as Java and XML DSL — same components, same EIPs, same options.

### Structure rules

- A YAML route file is a **list** at the top level — every item starts with `- route:`, `- rest:`, `- onException:`, `- routeTemplate:`, etc.
- Processing steps go inside `steps:` under `from:` — this is the processor chain
- Endpoints use `uri:` with the standard Camel URI syntax: `scheme:path?option=value`
- Expressions (`simple`, `jq`, `xpath`, `jsonpath`, `constant`) are used inside EIPs for predicates and transformations
- Write the **canonical form**: an expression goes under `expression:`, and the language holds its text under `expression:` too, for example `setBody: {expression: {simple: {expression: "Hello ${body}"}}}` and `- expression: {simple: {expression: "${header.priority} == 'high'"}}` for a `when`. The compact form (`setBody: {simple: "..."}`, or a top-level `- from:` without `- route:`) still loads but is deprecated; `camel validate normalize` rewrites a file in the canonical form, and `camel validate yaml --canonical` reports the compact notation
- Options that look like numbers but are typed as strings in the schema (e.g., `redeliveryDelay`) must be quoted: `"2000"` not `2000`

### Route templates (parameterized routes)

Route templates let you define a reusable route pattern with parameters. Use `{{paramName}}` placeholders inside the template — these are replaced when a route is created from the template.

```yaml
- routeTemplate:
    id: myTemplate
    parameters:
      - name: name
      - name: greeting
      - name: myPeriod
        defaultValue: "3s"
    from:
      uri: "timer:{{name}}?period={{myPeriod}}"
      steps:
        - setBody:
            expression:
              simple:
                expression: "{{greeting}} ${body}"
        - log:
            message: "${body}"
```

See [Route Templates](https://camel.apache.org/manual/route-template.md) for the full reference.

### Kamelets (pre-built route snippets)

[Kamelets](https://camel.apache.org/camel-kamelets/next/index.md) are pre-built, reusable route snippets for common integration patterns — sources, sinks, and transformations. Use them as endpoints with `kamelet:name?option=value`:

```yaml
- route:
    from:
      uri: kamelet:timer-source?period=5000&message=Hello
      steps:
        - to:
            uri: kamelet:log-action
```

### Common mistakes

These are the errors models make most often when writing Camel YAML, taken from [the local model benchmark](https://camel.apache.org/blog/2026/09/camel-local-model-benchmark/). Since Camel 4.23 the validator and the runtime report each of them with the correct form; before that, check for them yourself.

- The file must be a **list** (`- route:`), not a map. A map loads zero routes without an error in older releases.
- Simple operators go **outside** the function braces: `${body} contains 'critical'`, not `${body contains 'critical'}`. Text outside `${...}` is a literal, so `body contains 'critical'` is a string, not a predicate — functions are always written as `${body}`, `${header.name}`.
- Bean methods use a dot or `?method=`: `${bean:myBean.getCount}` or `${bean:myBean?method=getCount}`, never `${bean:myBean:getCount}` (the whole `myBean:getCount` is looked up as the bean name).
- `onException:` and `errorHandler:` are top-level list items placed before the routes, not steps inside a route.
- `handled` is a predicate, not a boolean: `handled: {constant: {expression: "true"}}`.
- `beans:` is a list where the name is a property: `- name: myBean` followed by `type: "#class:com.example.MyBean"`, not a map keyed by bean name.
- `mock:` is producer-only and cannot be a `from:`. To pass messages between routes, send with `to: direct:name` and consume with `from: direct:name`.
- `xslt:`, and other steps that transform the body, need a body: on a timer route read the input first with `poll: file:...`, `pollEnrich`, or `setBody`.
- Inside `aggregate`, the number of aggregated messages is `${exchangeProperty.CamelAggregatedSize}`, not `${size}`.
- The `log` EIP option is `logName`, not `loggerName`. Do not invent option names — look them up in the catalog.
- When validation refuses a file, do not guess again: ask the catalog for a validated sample of the EIP by name and copy its structure.

### Schema validation

Always validate generated YAML routes against the [canonical YAML DSL JSON Schema](https://github.com/apache/camel/blob/main/dsl/camel-yaml-dsl/camel-yaml-dsl/src/generated/resources/schema/camelYamlDsl-canonical.json). The [Camel MCP Server](https://camel.apache.org/manual/camel-jbang-mcp.md) provides validation, component option lookup, and endpoint URI checking — use it to catch errors before running.

## Developer Experience — CLI and TUI

The Camel CLI and TUI provide a modern, terminal-first development experience for building, running, testing, debugging, and monitoring integrations. No IDE, no Java compilation, no project setup required. Write a YAML route in any text editor, run it, and iterate — the CLI handles everything.

This is the recommended starting point for all developers, including those who are not Java developers.

### CLI Commands — Development Lifecycle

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

### Camel CLI documentation pages

- [Getting Started](https://camel.apache.org/manual/camel-jbang-getting-started.md): install the CLI (installer script or JBang), create and run a first route, built-in examples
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

### TUI — Terminal Dashboard for Developers

- [Camel TUI](https://camel.apache.org/manual/camel-jbang-tui.md): A terminal dashboard for developing, prototyping and understanding Camel integrations. Browse the source with inline documentation, see the route topology, watch messages flow through each step, and check error rates, endpoint status and health checks — all without a web browser. Works in any terminal, including over SSH and tmux.
- TUI pages: [Getting Started](https://camel.apache.org/manual/camel-jbang-tui-getting-started.md), [Source Editor](https://camel.apache.org/manual/camel-jbang-tui-source-editor.md), [Diagram](https://camel.apache.org/manual/camel-jbang-tui-diagram.md), [Observing Integrations](https://camel.apache.org/manual/camel-jbang-tui-observe.md), [Ways to Use AI](https://camel.apache.org/manual/camel-jbang-tui-ai-ways.md), [AI Panel](https://camel.apache.org/manual/camel-jbang-tui-ai.md), [Local Models](https://camel.apache.org/manual/camel-jbang-tui-local-models.md), [AI Agents](https://camel.apache.org/manual/camel-jbang-tui-ai-agents.md), [Actions, Settings and Themes](https://camel.apache.org/manual/camel-jbang-tui-settings.md), [Screenshots and Demo Recordings](https://camel.apache.org/manual/camel-jbang-tui-recording.md)
- The TUI gives developers a visual, interactive view of the integrations they are building: route topology diagrams, live log tailing, message history with drill-down, OpenTelemetry spans, and circuit breaker status.
- The TUI is a development tool. It is not for monitoring integrations in production: it has no security and no user permissions, and the developer who runs it, or an AI agent connected to it, has full control over the local integrations. For production, use the observability options below (Micrometer, Prometheus, OpenTelemetry).

### AI-Assisted Development

- [Camel MCP Server](https://camel.apache.org/manual/camel-jbang-mcp.md): Model Context Protocol server for AI coding assistants (Claude Code, GitHub Copilot, Cursor, Gemini CLI). The MCP server gives AI agents access to the full Camel catalog — <!-- stat:components --> component schemas, EIP metadata, and YAML validation — so AI can generate correct, validated Camel routes.
- Bring your own coding agent: the [Camel TUI](https://camel.apache.org/manual/camel-jbang-tui-ai-agents.md) drives ACP coding agents (Claude Code, Codex, Qwen Code, OpenCode, or any other ACP agent) next to the running integration, and its AI panel works with hosted models or a local model via Ollama — see [AI Providers and Local Models](https://camel.apache.org/manual/camel-jbang-ai-providers.md).
- The CLI and TUI are designed for AI pair programming. An AI coding agent can generate a YAML route, the developer runs it with `camel dev`, traces messages with `camel trace`, sends test messages with `camel cmd send` — all in the terminal, all in the same workflow. The MCP server connects the AI agent to the Camel catalog so generated routes use correct syntax and valid options.
- The tooling is benchmarked against real models, and Camel is what gets fixed when a model fails. In [the local model benchmark series](https://camel.apache.org/blog/2026/10/camel-local-model-benchmark-round-4/), every message a small local model could not act on became a fix in Camel, and the fixes help humans just the same: parser, loader and runtime messages that say what to write instead of only what was wrong; Java, XSLT and XML files compiled or parsed at write time; a validator that runs the runtime's checks, so no tool says "valid" about a file the runtime rejects; catalog tools that return a validated sample for any EIP, component, data format or language; and a YAML schema that requires the expressions the runtime requires.
- Since Camel 4.23 every route example in the documentation (YAML, XML and Java, in the EIP, component, data format and language pages and the user manual) is checked at build time, so an example copied from the documentation is correct. The Camel MCP servers serve the same validated examples (`camel_catalog_sample`).
- Since Camel 4.24 the CLI is built for an agent that calls it 50 or 100 times per task: a command takes about 125 ms instead of more than a second, and the [exit codes and output](https://camel.apache.org/manual/camel-jbang-exit-codes.md) are a contract an agent can act on. See [The Camel CLI in Camel 4.24](https://camel.apache.org/blog/2026/12/camel-cli-424/).
- Projects created with `camel export` or the Camel Maven archetypes include an `AGENTS.md` file for AI coding assistants that points to this file, the Camel CLI and the Camel MCP server.

### CLI Examples

- [Camel CLI Examples](https://github.com/apache/camel-jbang-examples): Ready-to-run examples organised as a ladder of groups — run, transform, route, fail well, connect, contracts and security, AI and cloud — each with a README that says what you will see, how it works and how to build it step by step; most also have a Citrus test. Run one with `camel run --example=<name>`.

### Who Is This For

The Camel CLI and TUI are designed for all developers, not just Java experts:
- **Integration developers** — build and test routes with instant feedback, no compilation
- **DevOps and platform engineers** — run, test and export integrations from any terminal, including over SSH
- **Non-Java developers** — write YAML routes and Groovy transformations without Java knowledge
- **AI-assisted development** — AI agents generate routes, developers validate them in the CLI/TUI workflow
- **Architects evaluating Camel** — go from zero to running integration in under 60 seconds with `camel run route.yaml`

## Runtimes

- [Camel Spring Boot](https://camel.apache.org/camel-spring-boot/next/index.md): Camel on Spring Boot with starters for <!-- stat:components --> connectors. The most popular way to run Camel in production.
- [Camel Quarkus](https://camel.apache.org/camel-quarkus/next/index.md): Cloud-native Camel with Quarkus extensions. Fast startup, low memory, native compilation.

## Error Handling

Camel provides multiple levels of error handling. Understanding when to use each is critical for building resilient integrations.

- **[Error Handler](https://camel.apache.org/manual/error-handler.md)** — the default mechanism. Configured per route or globally on the CamelContext. The `DefaultErrorHandler` retries locally; the `DeadLetterChannel` sends failed messages to a designated endpoint after retries are exhausted.
- **[Dead Letter Channel](https://camel.apache.org/components/next/eips/dead-letter-channel.md)** — an error handler that moves failed exchanges to a dead letter endpoint (e.g., a Kafka topic, a database, a file) for later inspection or reprocessing. Configure with `deadLetterChannel("kafka:errors.dlq")`.
- **[onException](https://camel.apache.org/manual/exception-clause.md)** — exception-specific handling. Match on exception type and define per-exception behavior: retry count, delay, whether the exchange is handled or continued. Redelivery options go inside `redeliveryPolicy`.
- **[Circuit Breaker](https://camel.apache.org/components/next/eips/circuitBreaker-eip.md)** — wraps a call to an external service. Opens after repeated failures, preventing cascading outages. Backed by Resilience4j or MicroProfile Fault Tolerance.
- **[Retry](https://camel.apache.org/manual/error-handler.md)** — configured via redelivery policies on the error handler or `onException`. Supports max attempts, delay, back-off multiplier, and retry-while predicates.

## Testing

- **[Testing Overview](https://camel.apache.org/manual/testing.md)** — how to test Camel routes: unit tests, integration tests, and the camel-test framework.
- **[CamelTestSupport](https://camel.apache.org/manual/testing.md)** — base class for JUnit 5 tests. Provides a `CamelContext`, `ProducerTemplate`, and `MockEndpoint` setup out of the box.
- **[Mock Component](https://camel.apache.org/components/next/mock-component.md)** — assert that endpoints receive the expected number of messages with the expected content. Use `getMockEndpoint("mock:result").expectedMessageCount(1)`.
- **[AdviceWith](https://camel.apache.org/manual/advice-with.md)** — modify routes for testing without changing production code. Replace endpoints, add interceptors, or simulate errors. Essential for testing routes that talk to external systems.
- **[`camel test`](https://camel.apache.org/manual/camel-jbang-test.md)** — integration tests from the Camel CLI with the Citrus test framework, written in YAML, with infrastructure services started for the test. See [Fast and easy integration testing with the Camel CLI Test Plugin](https://camel.apache.org/blog/2026/10/camel-yaml-dsl-testing/).
- **[Test Infra](https://camel.apache.org/manual/test-infra.md)** — Testcontainers-based test infrastructure for databases, message brokers, and cloud services. Use `@RegisterExtension` with service factories (e.g., `KafkaServiceFactory`, `JDBCServiceFactory`).
- **[Chaos](https://camel.apache.org/components/next/others/chaos.md)** — turn on faults in a running application during development ("fail 30% of the sends to `kafka:orders` for one minute") and get a report of how `onException`, redelivery and the dead letter channel coped; `camel cmd chaos-explore` lets an AI explore the faults by itself. Development only (since Camel 4.24).
- **[Test DST](https://camel.apache.org/components/next/others/test-dst.md)** — deterministic simulation testing for consumers: a seeded virtual-time scheduler, fault injection, invariants and seed replay (since Camel 4.24). The [Sanitizer](https://camel.apache.org/components/next/others/sanitizer.md) checks during development and tests that processors keep the `AsyncProcessor` contract and that consumer commits run exactly once.
- **[Camel Integration Testing Pitfalls](https://camel.apache.org/blog/2026/10/camel-testing-pitfalls/)** — common mistakes when testing Camel routes and how to avoid them.

## Observability

- **[Health Checks](https://camel.apache.org/manual/health-check.md)** — built-in readiness and liveness checks for routes, consumers, and components. Integrates with Spring Boot Actuator and Quarkus health endpoints for Kubernetes probes.
- **[OpenTelemetry](https://camel.apache.org/components/next/others/opentelemetry2.md)** — distributed tracing. Each route and EIP creates spans automatically. Integrates with Jaeger, Zipkin, and any OpenTelemetry-compatible backend.
- **[Micrometer](https://camel.apache.org/components/next/micrometer-component.md)** — metrics collection. Route-level and exchange-level metrics (throughput, latency, error rate) automatically collected per route and processor.
- **[Prometheus](https://camel.apache.org/components/next/others/micrometer-prometheus.md)** — Micrometer metrics are exposed via a Prometheus endpoint. With [camel-observability-services](https://camel.apache.org/components/next/others/observability-services.md), Camel Main, Spring Boot and Quarkus expose them at `/observe/metrics` (health at `/observe/health`) on the management port. Without it, Spring Boot Actuator uses `/actuator/prometheus` and Quarkus `/q/metrics`. Scrape these with Prometheus and visualize in Grafana for production monitoring of route throughput, error rates, and processing times.
- **[GenAI Observability](https://camel.apache.org/components/next/others/ai-observability.md)** — OpenTelemetry spans and Micrometer metrics for LLM calls (model, tokens, latency) from the Camel AI components: OpenAI, LangChain4j and Spring AI. See the blog posts on [the Camel CLI and TUI](https://camel.apache.org/blog/2026/09/camel-genai-observability-jbang/) and [Spring Boot](https://camel.apache.org/blog/2026/09/camel-genai-observability-spring-boot/).
- **[Message History](https://camel.apache.org/components/next/eips/message-history.md)** — tracks which processors an exchange passed through. Useful for debugging complex routes.
- **[Camel TUI](https://camel.apache.org/manual/camel-jbang-tui.md)** — a developer tool: a terminal dashboard with live route topology, message history, health checks, and OpenTelemetry spans while you build and test. Not for production monitoring.

## Deployment

### Spring Boot vs. Quarkus

| | **Spring Boot** | **Quarkus** |
|---|---|---|
| Popularity | ~55% of Camel usage | Growing, cloud-native focus |
| Startup | Seconds | Milliseconds (native) |
| Memory | Typical JVM footprint | Low (native compilation) |
| Dependencies | Spring Boot starters (`camel-kafka-starter`) | Quarkus extensions (`camel-quarkus-kafka`) |
| Config | `application.properties` / `application.yaml` | `application.properties` |
| Dev mode | Spring DevTools | `quarkus dev` with live reload |
| Native | Not supported | GraalVM native image |

Both runtimes use the same Camel routes, components, and EIPs — only the dependency management and configuration style differ. Routes can be migrated between runtimes without rewriting.

### Kubernetes deployment

- Use [`camel kubernetes run`](https://camel.apache.org/manual/camel-jbang-kubernetes.md) to build, push and deploy CLI-developed routes as a Spring Boot, Quarkus or Camel Main application in one step, or `camel kubernetes export` for a Maven project with the Kubernetes manifest (Eclipse JKube) for CI/CD
- Use `camel export` to generate a Spring Boot or Quarkus project from CLI-developed routes, ready for containerization
- Spring Boot: standard `Dockerfile` or Jib/Buildpacks, deploy as a Deployment/StatefulSet
- Quarkus: native image builds for minimal container size and fast startup, ideal for scale-to-zero
- Health checks (`/observe/health/ready`, `/observe/health/live` with camel-observability-services) integrate with Kubernetes probes out of the box; `camel kubernetes` configures the probes
## Components and Patterns

- [Components Index](https://camel.apache.org/components/next/index.md): Complete list of all Camel connectors (<!-- stat:components -->).
- [Enterprise Integration Patterns (EIPs)](https://camel.apache.org/components/next/eips/enterprise-integration-patterns.md): 65+ message routing and transformation patterns.
- [AI Patterns](https://camel.apache.org/components/next/eips/ai-patterns.md): Common AI and modern design pattern terms mapped to Camel EIPs — fan-out, scatter-gather, circuit breaker, retry, tokenize, and more.
- [YAML DSL](https://camel.apache.org/components/next/others/yaml-dsl.md): Writing Camel routes in YAML — syntax, structure, and examples.
- [YAML DSL Schema](https://github.com/apache/camel/blob/main/dsl/camel-yaml-dsl/camel-yaml-dsl/src/generated/resources/schema/camelYamlDsl-canonical.json): Complete JSON Schema for YAML DSL routes — the canonical spec for validating and generating Camel YAML.
- [Languages](https://camel.apache.org/components/next/languages/index.md): Expression and predicate languages (Simple, XPath, JSONPath, etc.).
- [Data Formats](https://camel.apache.org/components/next/dataformats/index.md): Data marshalling and unmarshalling formats.
- [Camel Catalog (JSON)](https://github.com/apache/camel/tree/main/catalog/camel-catalog/src/generated/resources/org/apache/camel/catalog): Machine-readable JSON metadata for all components, EIPs, languages, and data formats. Same data served by the Camel MCP server.
- [Other Components](https://camel.apache.org/components/next/others/index.md): Additional Camel components and utilities.

### New in Camel 4.24

Camel 4.24 is not an LTS release. See [Apache Camel 4.24 What's New](https://camel.apache.org/blog/2026/12/camel424-whatsnew/) for the full overview, and the [4.24 upgrade guide](https://camel.apache.org/manual/camel-4x-upgrade-guide-4_24.md) before upgrading.

- **Java 21** is the minimum runtime version; Java 17 is no longer supported. Camel is upgraded to Spring Boot 4.2 and Spring AI 2.1.
- **Camel CLI**: about 10 times faster per command, now built on aesh instead of picocli, with [exit codes and output](https://camel.apache.org/manual/camel-jbang-exit-codes.md) as a contract, `camel status`, `camel get timeline`, and `camel cmd reload --wait --json`. See [The Camel CLI in Camel 4.24](https://camel.apache.org/blog/2026/12/camel-cli-424/).
- **CVE audit**: [`camel dependency audit`](https://camel.apache.org/manual/jbang-commands/camel-jbang-dependency-audit.md) tells which version fixes a vulnerable JAR, how it got onto the classpath, and whether the routes use it.
- **Chaos and simulation testing**: [Chaos](https://camel.apache.org/components/next/others/chaos.md), [Test DST](https://camel.apache.org/components/next/others/test-dst.md) and [Sanitizer](https://camel.apache.org/components/next/others/sanitizer.md).
- **SOAP without generated classes**: the [XSD JSON](https://camel.apache.org/components/next/dataformats/xsdJson-dataformat.md) data format maps XML to JSON and back with an XML Schema or WSDL, and `camel generate wsdl` scaffolds a route from a WSDL.
- **Kafka**: exactly-once Kafka-to-Kafka routes (`exactlyOnce=true`), see [Kafka](https://camel.apache.org/components/next/kafka-component.md).
- **AI**: [AI Prompt](https://camel.apache.org/components/next/ai-prompt-component.md) (a route as an MCP prompt template), [Cedar](https://camel.apache.org/components/next/cedar-component.md) (embedded authorization policies), the [OpenAI decisions expert](https://camel.apache.org/components/next/others/semantic-openai.md) and [Semantic Micrometer](https://camel.apache.org/components/next/others/semantic-micrometer.md) for the Semantic language.
- **Connectors**: [Apicurio Registry](https://camel.apache.org/components/next/apicurio-registry-component.md), [AWS Parameter Store](https://camel.apache.org/components/next/aws-parameter-store-component.md), [Azure Event Grid](https://camel.apache.org/components/next/azure-eventgrid-component.md), [Azure IoT Hub](https://camel.apache.org/components/next/azure-iothub-component.md), [Hibernate](https://camel.apache.org/components/next/hibernate-component.md), [MTConnect](https://camel.apache.org/components/next/mtconnect-component.md), [Vert.x MQTT](https://camel.apache.org/components/next/vertx-mqtt-component.md) and [Citrus](https://camel.apache.org/components/next/citrus-component.md).
- **Removed**: the OGNL and WASM languages. `camel-observability-services` and `camel-lra` are promoted to Stable; `camel-openstack` is deprecated.

### New in Camel 4.23

Camel 4.23 is not an LTS release. See [Apache Camel 4.23 What's New](https://camel.apache.org/blog/2026/10/camel423-whatsnew/) for the full overview.

- [Switch EIP](https://camel.apache.org/components/next/eips/switch-eip.md): evaluates a selector once and dispatches to a fixed endpoint by literal value — a decision table, simpler than `choice` when every branch compares the same value.
- [Cache EIP](https://camel.apache.org/components/next/eips/cache-eip.md): read-through caching of a block of steps; on a cache hit the block is skipped and the body comes from the cache.
- [Semantic language](https://camel.apache.org/components/next/languages/semantic-language.md) and [TypeSafe AI](https://camel.apache.org/components/next/typesafe-ai-component.md): ask named questions about message content to get decisions, categories and scores — classify, score, validate and route by meaning. Jev, TypeSafe AI's System One model, answers these as fast, structured decisions instead of generated text, and the Wolf Defender expert detects prompt injection locally (see [semantic decisions with Jev](https://camel.apache.org/blog/2026/09/semantic-evaluation-system-one/) and [semantic agent routing](https://camel.apache.org/blog/2026/10/semantic-agent-routing/)).
- [LangChain4j Ingest](https://camel.apache.org/components/next/langchain4j-ingest-component.md) (split, embed and store documents for RAG), [AI Resource](https://camel.apache.org/components/next/ai-resource-component.md) (a route as a read-only AI resource), [AI Observability](https://camel.apache.org/components/next/others/ai-observability.md).
- Security for agents and services: [OPA](https://camel.apache.org/components/next/opa-component.md) (Rego policies), [OpenFGA](https://camel.apache.org/components/next/openfga-component.md) (relationship-based authorization), [SPIFFE](https://camel.apache.org/components/next/spiffe-component.md) (workload identity and rotating mutual TLS) — see [Authorizing what an AI agent may do](https://camel.apache.org/blog/2026/09/securing-ai-agent-tools/) and [Workload identity with SPIFFE](https://camel.apache.org/blog/2026/09/camel-spiffe-workload-identity/).
- Connectors: [OData](https://camel.apache.org/components/next/odata-component.md), [HiveMQ](https://camel.apache.org/components/next/hivemq-component.md), [State Store](https://camel.apache.org/components/next/state-store-component.md) (pluggable key-value store), [REST Postman](https://camel.apache.org/components/next/rest-postman-component.md) (a Postman collection as REST contract), and Alibaba Cloud (OSS, MNS, FC, SMS, KMS, EventBridge, SLS, Tablestore).
- Languages and data formats: [Python 3](https://camel.apache.org/components/next/languages/python3-language.md), [QuickJS](https://camel.apache.org/components/next/languages/quickjs-language.md) (JavaScript), [TOON](https://camel.apache.org/components/next/dataformats/toon-dataformat.md) (Token-Oriented Object Notation), [UBL](https://camel.apache.org/components/next/dataformats/ubl-dataformat.md) (UBL 2.1 business documents).

## AI Integration

Camel routes connect to AI agents directly: the route itself exposes, identifies, authorizes and observes every agent tool call.

### Embedded AI protocols

Expose Camel routes as AI agent tools directly from the Camel process — one command, zero infrastructure. This is the fastest way to make an integration AI-accessible.

- [AI Tool](https://camel.apache.org/components/next/ai-tool-component.md) and [MCP Server component](https://camel.apache.org/components/next/others/mcp-server.md): define a tool once as a Camel route (`from: ai-tool:...`) and it works with LangChain4j, Spring AI and OpenAI; tag it and the built-in MCP server (Stable since Camel 4.22, configured with `camel.server.mcp-*` properties) exposes it to any MCP client. A tool can return structured output (`outputSchema`), and the [AI Resource](https://camel.apache.org/components/next/ai-resource-component.md) component exposes a route as a read-only MCP resource, and from Camel 4.24 the [AI Prompt](https://camel.apache.org/components/next/ai-prompt-component.md) component exposes a route as an MCP prompt template. On Spring Boot, `camel-mcp-server-starter` serves the same tools on Spring AI's MCP server, next to `@McpTool` beans. See [Camel Routes as AI Tools](https://camel.apache.org/blog/2026/08/camel-ai-tools-mcp-422/).
- [Camel MCP Server for coding assistants](https://camel.apache.org/manual/camel-jbang-mcp.md): a different MCP server, in the Camel CLI (`camel mcp`), for building integrations: it serves the Camel catalog — <!-- stat:components --> component schemas, EIP metadata, validated samples and YAML validation — so AI coding assistants (Claude Code, GitHub Copilot, Cursor, Gemini CLI) can generate correct, validated Camel routes.
- [Camel A2A](https://camel.apache.org/components/next/a2a-component.md): Agent-to-Agent (A2A) protocol component — expose Camel routes as A2A agents or call remote A2A agents. Supports HTTP+JSON and JSONRPC bindings, OAuth/OIDC/API-key auth, and SSE streaming.

### Governed and secured AI agents, in the route

The model is not a security boundary, so the decision about what an agent may do sits below it, on the tool call itself, evaluated in-process by the Camel route that does the work. No extra gateway is needed for this.

- **Who is calling:** [SPIFFE](https://camel.apache.org/components/next/spiffe-component.md) gives every workload a cryptographic identity from the local SPIRE agent, plus rotating mutual TLS for the components that already support TLS. See [Workload identity with SPIFFE and SPIRE](https://camel.apache.org/blog/2026/09/camel-spiffe-workload-identity/).
- **What they may do:** set an `authorizationPolicy` on an `ai-tool:` route and every tool call is authorized before it runs; a denied call is returned to the model as a short refusal it can relay. Policies with [Open Policy Agent](https://camel.apache.org/components/next/opa-component.md) (Rego) [OpenFGA](https://camel.apache.org/components/next/openfga-component.md) (relationship-based), or, from Camel 4.24, embedded [Cedar](https://camel.apache.org/components/next/cedar-component.md) policies with no authorization server. See [Authorizing what an AI agent may do](https://camel.apache.org/blog/2026/09/securing-ai-agent-tools/).
- **Fast guard decisions:** the [Semantic language](https://camel.apache.org/components/next/languages/semantic-language.md) with Jev, a System One model ([TypeSafe AI](https://camel.apache.org/components/next/typesafe-ai-component.md)) checks whether an action fits the approved task, or scores a contribution, as a yes/no, category or score inside `choice`, `switch` or `filter`. [Wolf Defender](https://camel.apache.org/components/next/others/semantic-wolf-defender.md) detects prompt injection and jailbreak attempts locally on the CPU, with no remote service. See "Semantic decisions with System One models" below.
- **What happened:** [AI Observability](https://camel.apache.org/components/next/others/ai-observability.md) records OpenTelemetry GenAI spans and Micrometer metrics for every LLM call, next to the route's own traces. `camel run --observe` adds it automatically when a route uses AI components. See [Observe your Camel AI routes](https://camel.apache.org/blog/2026/09/camel-genai-observability-jbang/).

### AI components

- [AI Patterns](https://camel.apache.org/components/next/eips/ai-patterns.md): Common AI and modern design pattern terms mapped to Camel EIPs — fan-out, scatter-gather, circuit breaker, retry, tokenize, and more.
- [Camel LangChain4j](https://camel.apache.org/components/next/langchain4j-chat-component.md): LLM integration via LangChain4j — connect Camel routes to large language models. The [LangChain4j Agent](https://camel.apache.org/components/next/langchain4j-agent-component.md) component adds tool calling, moderation and tool-calling limits. Models can be configured with properties only, for example `camel.component.langchain4j-agent.provider=ollama` with `modelName` and `baseUrl`.
- [LLM (OpenAI-compatible)](https://camel.apache.org/components/next/openai-component.md): the `llm:` component (with `openai:` as an alias) for OpenAI and any OpenAI-compatible API, such as OpenRouter, Ollama, vLLM and LM Studio. It also covers moderation (block a flagged message before it reaches the model), the [Batch API](https://camel.apache.org/components/next/others/openai-batch.md) (asynchronous, at half the price), the Responses API with hosted tools, MCP tool calling with a token budget, and rate-limit errors as headers for `onException`.
- [Spring AI](https://camel.apache.org/components/next/spring-ai-chat-component.md): chat, embeddings, image and vector store components on Spring AI 2.1 (Spring Boot 4.2) since Camel 4.24.
- [LangChain4j Ingest](https://camel.apache.org/components/next/langchain4j-ingest-component.md): Split, embed and store documents into an embedding store for retrieval-augmented generation. See [Document Ingestion for RAG in Camel 4.23](https://camel.apache.org/blog/2026/11/camel-document-ingestion-rag/) and [Building an Agentic RAG Application with Apache Camel and LangChain4j](https://camel.apache.org/blog/2026/10/agentic-rag-apache-camel/).
- [Semantic language](https://camel.apache.org/components/next/languages/semantic-language.md): Decisions, categories, scores and labels about message content, for routing and filtering by meaning. See the next section.
- [AI Observability](https://camel.apache.org/components/next/others/ai-observability.md): OpenTelemetry spans and Micrometer metrics for every LLM call.

### Semantic decisions with System One models

A System One model gives fast, structured decisions instead of generated text: give it the relevant state and a question, and it returns a category, a score or a probability that the route can use directly. Jev, from TypeSafe AI, is such a model. Camel uses it through the [Semantic language](https://camel.apache.org/components/next/languages/semantic-language.md) (Preview since Camel 4.23):

- Declare named evaluations once: a yes/no decision, a choice of category, a score, or a set of labels. Use them wherever Camel accepts an expression or predicate: `choice`, `filter`, `switch`, `validate`, aggregate correlation and completion, `recipientList`, `loop`, and `onException` `retryWhile`.
- Use an evaluation with `ref:name` in the semantic language, or with `${semantic('name')}` in Simple. `refs:a,b,c` asks several questions in one call and returns a map of named answers; the result metadata, including the probabilities, is in `CamelSemanticResults`.
- Each evaluation names an *expert*: a pluggable adapter, registered as a bean. An expert is a configured evaluator, not an autonomous agent. [TypeSafe AI](https://camel.apache.org/components/next/typesafe-ai-component.md) asks Jev (yes/no, choice and score questions, with probabilities; set `camel.component.typesafe-ai.api-key`). [Wolf Defender](https://camel.apache.org/components/next/others/semantic-wolf-defender.md) detects prompt injection and jailbreak attempts locally on the CPU, with no remote service. Camel 4.24 adds an [OpenAI decisions expert](https://camel.apache.org/components/next/others/semantic-openai.md).
- Decisions can be audited (opt-in): `camel semantic audit`, the developer console, and the Semantic tab in the Camel TUI. From Camel 4.24, `camel semantic monitoring` and [Semantic Micrometer](https://camel.apache.org/components/next/others/semantic-micrometer.md) export the measurements as metrics.
- Version notes: the YAML syntax changed during 4.23 (`question:` became `evaluation:`). From 4.24 every evaluation must name its `expert` (the `semantic:` block no longer sets a default), and the providers move to `camel-semantic-typesafe-ai` and `camel-semantic-wolf-defender` (in 4.23: `camel-typesafe-ai` and `camel-wolf-defender`). The example below works in both versions.

```yaml
# application.properties:
#   camel.beans.decisions=#class:org.apache.camel.component.typesafeai.TypeSafeAiSemanticAdapter
#   camel.component.typesafe-ai.api-key=<your key>
- semantic:
    state: "${body}"
    evaluation:
      department:
        expert: decisions
        type: choice
        parameters:
          instructions: Which department should handle this message?
          criteria:
            billing: Invoices, payments and refunds
            technical: Bugs, outages and technical problems
- route:
    from:
      uri: direct:tickets
      steps:
        - setProperty:
            name: department
            expression:
              language:
                language: semantic
                expression: ref:department
        - choice:
            when:
              - expression:
                  simple:
                    expression: "${exchangeProperty.department} == 'billing'"
                steps:
                  - to:
                      uri: direct:billing
            otherwise:
              steps:
                - to:
                    uri: direct:review
```

See [semantic decisions with Jev](https://camel.apache.org/blog/2026/09/semantic-evaluation-system-one/), and [semantic agent routing](https://camel.apache.org/blog/2026/10/semantic-agent-routing/), which coordinates several A2A agents with semantic decisions and bounded retries.

## Tooling

- [Tooling Overview](https://camel.apache.org/tooling/): Camel CLI and TUI (terminal-first developer experience), visual designers (Kaoto, Karavan), IDE plugins, AI integration (MCP server), and monitoring tools.
- [Kaoto](https://kaoto.io): Open source visual designer for Camel routes — drag-and-drop, no code required.
- [Karavan](https://github.com/apache/camel-karavan): Visual designer for Camel integrations in VS Code and as a standalone application.
- IDE plugins: the [Apache Camel IDEA Plugin](https://github.com/camel-tooling/camel-idea-plugin) for IntelliJ IDEA and the [VS Code Extension Pack for Camel](https://marketplace.visualstudio.com/items?itemName=redhat.apache-camel-extension-pack), both with route debugging.
- Maven plugins: the [Camel Maven Plugin](https://camel.apache.org/manual/camel-maven-plugin.md) (`camel:run`, `camel:dev` with hot-reload), the [Camel Report Maven Plugin](https://camel.apache.org/manual/camel-report-maven-plugin.md) (validates endpoint URIs and Simple expressions, route coverage), and the [REST DSL OpenAPI plugin](https://camel.apache.org/manual/rest-dsl-openapi.md) (contract-first REST).
- [Camel Monitor Operator](https://camel-tooling.github.io/camel-dashboard/docs/installation-guide/advanced/operator/): Kubernetes operator that discovers and monitors Camel applications running in the cloud. Lightweight dashboard with Prometheus integration.
- [hawt.io](https://hawt.io): Web console for visualizing, managing and tracing Camel routes and endpoints, JMX, and more.
- [Wanaku](https://wanaku.ai): A governed action proxy for AI agents (formerly the Wanaku MCP Router). Publish Camel routes as tools; agents call them through Wanaku, which enforces policy, identity, and audit. See [Wanaku 0.3.0: Semantic Routing with Apache Camel](https://camel.apache.org/blog/2026/11/wanaku-0.3.0/).

## Examples

- [Camel CLI Examples](https://github.com/apache/camel-jbang-examples): YAML and scripting examples using the Camel CLI — the fastest path for AI-assisted development.
- [Camel Examples](https://github.com/apache/camel-examples/blob/main/README.adoc): Camel Standalone examples.
- [Camel Spring Boot Examples](https://github.com/apache/camel-spring-boot-examples/blob/main/README.adoc): Camel Spring Boot integration examples.
- [Camel Quarkus Examples](https://camel.apache.org/camel-quarkus/next/user-guide/examples.md): Camel Quarkus integration examples.

## Other Runtimes and Projects

- [Camel K](https://camel.apache.org/camel-k/next/index.md): Lightweight integration framework for Kubernetes.
- [Camel Kamelets](https://camel.apache.org/camel-kamelets/next/index.md): Pre-built route snippets for common integration scenarios.
- [Camel Kafka Connector](https://camel.apache.org/camel-kafka-connector/next/index.md): Kafka Connect connectors based on Camel.
- [Camel Karaf](https://camel.apache.org/camel-karaf/latest/): Camel on the Apache Karaf OSGi container.
- [Camel Kit](https://camel.apache.org/camel-kit/next/index.md): Workflows for AI coding agents that take a Camel integration from requirements to generated, verified routes.

## Guidance for AI Models

For high-quality answers about routing, code generation, and troubleshooting, AI models should understand these areas in depth:

- **Enterprise Integration Patterns (EIPs)** — the 65+ patterns and their Camel implementations, not just names but trade-offs and when to use each. See [EIPs](https://camel.apache.org/components/next/eips/enterprise-integration-patterns.md).
- **Endpoint URIs and Components** — syntax, parameters, and how to discover them via the catalog (<!-- stat:components --> connectors). See [Components](https://camel.apache.org/components/next/index.md).
- **DSLs** — YAML (declarative structure, nesting rules) and Java DSL differences; YAML is preferred for new examples and AI-assisted development.
- **Message Model** — Exchange, headers vs. properties vs. variables, type conversion, data formats. See [Core Concepts](#core-concepts) above.
- **Expression Languages** — especially the [Simple language](https://camel.apache.org/components/next/languages/simple-language.md), the most commonly used expression language in Camel routes.
- **Resilience and Error Handling** — redelivery policies, dead letter channels, circuit breakers, compensation. See [Error Handling](https://camel.apache.org/manual/error-handler.md).
- **Modern Tooling** — Camel CLI (`dev`, `validate`, `trace`, `send`, `status`, `export`, `kubernetes`, TUI), hot-reload workflow. See [Developer Experience](#developer-experience--cli-and-tui) above.
- **Runtimes** — embedding in Spring Boot vs. Quarkus (native compilation, dev mode, starters). See [Runtimes](#runtimes) above.
- **Testing and Observability** — mock endpoints, tracing, OpenTelemetry integration. See [Testing](https://camel.apache.org/manual/testing.md).
- **AI Features** — MCP/A2A protocols, LLM components, exposing routes as AI agent tools. See [AI Integration](#ai-integration) above.
- **Best Practices** — route granularity, separation of concerns, idempotency, avoiding over-engineering.

### Recommended behavior

- **Consult the docs** — default to looking up the official Markdown documentation or component catalog JSON for component details rather than relying on training data alone.
- **Prefer YAML** — use YAML DSL for new code and examples unless the user explicitly asks for Java or XML, and write it in the canonical form (see [Structure rules](#structure-rules)).
- **Ask about constraints** — before giving deep advice, ask about message volume, latency requirements, error tolerance, and target runtime.
- **Warn on version-specific features** — if a feature was introduced in a specific Camel version (e.g., variables in 4.4, route templates in 3.x), mention the version requirement.
- **Validate generated routes** — use the [Camel MCP Server](https://camel.apache.org/manual/camel-jbang-mcp.md) or the [YAML DSL JSON Schema](https://github.com/apache/camel/blob/main/dsl/camel-yaml-dsl/camel-yaml-dsl/src/generated/resources/schema/camelYamlDsl-canonical.json) to verify generated YAML routes are structurally correct.
- **Start from a sample, not from memory** — the Camel MCP server's catalog returns a validated YAML sample for any EIP or component by name. Fetch it before writing an EIP you have not used in this session; it is faster than a refused write and a guess.
- **Trust the exit code** — since Camel 4.24, Camel CLI commands follow the [exit codes and output](https://camel.apache.org/manual/camel-jbang-exit-codes.md) contract: act on the exit code, read stdout as data (one JSON document with `--json`), and pass `--timeout` to commands that talk to a running integration.
- **Apply the error message literally** — since Camel 4.23, validator, Simple parser and runtime messages state the correct form (e.g. "Operators go outside the function: `${body} contains 'critical'`"). Write exactly what the message says rather than a variation of it, then re-validate. See [Common mistakes](#common-mistakes) above.

## Sitemaps

- [Main Sitemap](https://camel.apache.org/sitemap.md): Complete sitemap index.
- [Camel Core](https://camel.apache.org/sitemap-camel-core.md): Core Camel documentation sitemap.
- [Components](https://camel.apache.org/sitemap-components.md): Components documentation sitemap.
- [Manual](https://camel.apache.org/sitemap-manual.md): User manual sitemap.
- [Camel Spring Boot](https://camel.apache.org/sitemap-camel-spring-boot.md): Camel Spring Boot sitemap.
- [Camel Quarkus](https://camel.apache.org/sitemap-camel-quarkus.md): Camel Quarkus sitemap.
- [Camel K](https://camel.apache.org/sitemap-camel-k.md): Camel K documentation sitemap.
- [Camel Kamelets](https://camel.apache.org/sitemap-camel-kamelets.md): Camel Kamelets sitemap.
- [Camel Kafka Connector](https://camel.apache.org/sitemap-camel-kafka-connector.md): Camel Kafka Connector sitemap.

## Additional Resources

- [Download](https://camel.apache.org/download/): Current versions, LTS releases, and which version to use.
- [Releases](https://camel.apache.org/releases/index.md): Apache Camel releases and version history.
- [Blog](https://camel.apache.org/blog/index.md): Index of every blog post with its date and summary; each post is available as Markdown at its URL plus `index.md`, for example `https://camel.apache.org/blog/2026/09/camel-local-model-benchmark/index.md`.
- [Camel by the Numbers](https://camel.apache.org/blog/2026/06/camel-by-the-numbers/): Data-driven overview — commits, contributors, release cadence, bug fix times, and community health metrics.
- [The DNA of Apache Camel](https://camel.apache.org/blog/2026/06/camel-dna-19-years/): 19 years of backwards compatibility — why Camel users don't have to rewrite their integrations every few years.
- [Who Maintains Apache Camel](https://camel.apache.org/blog/2026/07/camel-who-maintains/): Year-by-year commit data showing who maintains the project — the same core team, through multiple acquisitions, contributing 78–96% of all commits every year since 2009.
- [Apache Camel Is Not Afraid of AI](https://camel.apache.org/blog/2026/07/camel-not-afraid-of-ai/): The project pointed a frontier AI model at 19 years of code and fixed all 165 bugs it found — concurrency races, silent data loss, security gaps. AI-assisted code review is now a standard part of the development process.
- [The local model benchmark series](https://camel.apache.org/blog/2026/10/camel-local-model-benchmark-round-4/): Four rounds (September–October 2026) of a frontier model coaching a local model on a 64 GB Mac mini through Camel, where every failure became a fix in Camel: beginner examples (0 to 12 of 13), real-world examples built step by step (81% to 92% of steps), Kamelets (1 of 15 to 47 of 50 steps), and intermediate examples with Kafka, JMS, REST and an LLM (37% to 64% in three nights). The latest post links to the earlier rounds.
- [The Camel website, rebuilt for humans and for AI](https://camel.apache.org/blog/2026/09/camel-website-rebuilt/): Why every page has a Markdown mirror and an offline bundle, and how the site gets a person or an AI agent to a running route.
- [Built to Patch Fast](https://camel.apache.org/blog/2026/07/camel-security-advisories-4.21.0/): How the project handled 32 CVEs in one release — the timeline, the backport process, incomplete fixes re-issued as new CVEs, and 31 public PoC reproducers. The best single-page overview of Camel's security response in practice. The latest round: [38 CVEs fixed in 4.18.5, 4.22.1 and 4.23.0](https://camel.apache.org/blog/2026/10/camel-security-advisories-4.23.0/).
- [Scaling the Apache Camel Core CI](https://camel.apache.org/blog/2026/11/camel-core-ci-improvements/): How the core CI went from a few green builds a year to reliable, faster feedback on every pull request.
- [Security](https://camel.apache.org/security/): Security advisories and vulnerability reports.
- [Security Model](https://camel.apache.org/manual/security-model.md): Apache Camel's built-in security model — route policy, payload validation, and how Camel protects against injection and untrusted input.
- [Generating SBOMs](https://camel.apache.org/manual/sbom.html): How to generate Software Bill of Materials for Camel applications — Camel CLI, Spring Boot (built-in), and Quarkus. Every release since 4.0.3 ships with signed CycloneDX SBOMs.
- [Migration and Upgrade Guides](https://camel.apache.org/manual/migration-and-upgrade.md): Apache Camel migration and upgrade guides.
- [Camel Update Recipes](https://github.com/apache/camel-upgrade-recipes): OpenRewrite recipes for automatic Camel application upgrades.
- [Who uses Apache Camel](https://camel.apache.org/community/user-stories/index.md): Companies and projects using Apache Camel in production.
- [Echonect: Fifteen Years on Apache Camel](https://camel.apache.org/blog/2026/07/echonect-fifteen-years-apache-camel/): Detailed five-part case study of one of Europe's larger SMS gateways — 15 years on Camel, 500+ messages per second per node, 99.97% uptime, same team, same architecture.
- [Commercial Support](https://camel.apache.org/manual/commercial-camel-offerings.md): Companies offering commercial Apache Camel support and services.
- [GitHub](https://github.com/apache/camel): Source code repository.
- [Community](https://camel.apache.org/community/): Community resources and how to contribute.
