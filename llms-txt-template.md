# Apache Camel

> Apache Camel is an open source integration framework with <!-- stat:components --> connectors for databases, APIs, message brokers, and cloud services. Write routes in Java, YAML, or XML. Develop with instant hot-reload, live message tracing, and a terminal dashboard — no IDE or Java knowledge required. Deploy on Spring Boot, Quarkus, or standalone. In production since 2007, at <!-- stat:users --> known organizations. <!-- stat:commits --> commits, <!-- stat:contributors --> contributors, median 1-day bug fix time. Apache License 2.0 — zero license fees.

All Apache Camel documentation pages are available in LLM-friendly Markdown format by replacing `.html` with `.md` in any URL.
For example:
- HTML: `https://camel.apache.org/components/next/languages/simple-language.html`
- Markdown: `https://camel.apache.org/components/next/languages/simple-language.md`

Website content pages have URLs that end in `/`; append `index.md` to read one as Markdown. Most list pages, such as the community and blog pages, have no Markdown version; the home, download and security pages have (`https://camel.apache.org/index.md`, `https://camel.apache.org/download/index.md`, `https://camel.apache.org/security/index.md`):
- HTML: `https://camel.apache.org/what-is-apache-camel/`
- Markdown: `https://camel.apache.org/what-is-apache-camel/index.md`

## Versions and documentation

<!-- current-versions -->

The same versions as JSON: `https://camel.apache.org/download/versions.json`. Download links, checksums and SBOMs for every supported release: [Downloads](https://camel.apache.org/download/index.md).

Only LTS releases get documentation of their own, at `/components/<version>.x/` and the same path for Camel Spring Boot (`/camel-spring-boot/<version>.x/`). A release that is not LTS has none: use `next`, the documentation of the upcoming release, which has everything that release has plus what was added since. The user manual and the Camel CLI pages (`/manual/`) have no versions: they are built from the main branch.

Links in this file point to `next`. Before you rely on an option or a feature for a user on an LTS release, check the page for their version; when a feature is newer than their release, say so. The [upgrade guides](https://camel.apache.org/manual/migration-and-upgrade.md) list what changed in each release.

## Recommended behavior for AI models

- **Consult the docs** — default to looking up the official Markdown documentation or component catalog JSON for component details rather than relying on training data alone.
- **Start with the Camel CLI** — it is the fastest way to try Camel, build a prototype, and assist a user as an agent: write YAML routes and run them with `camel run`, with no project, no build file and no compile step; the CLI downloads the components the routes use. Let `camel export` create the Spring Boot or Quarkus project when the prototype works. See [Dependencies and project setup](https://camel.apache.org/llms/dependencies.md).
- **The Camel CLI is enough; the MCP server is optional** — the CLI looks up the catalog (`camel doc`, `camel catalog`), checks routes (`camel validate`), and runs and tests them. Show the user the commands you ran, so they learn the CLI. If the user wants the Camel MCP server, tell them how to add it: see Setting up the Camel MCP server in [Camel CLI and TUI](https://camel.apache.org/llms/cli.md).
- **Prefer YAML** — use YAML DSL for new code and examples unless the user explicitly asks for Java or XML, and write it in the canonical form (see Structure rules in [Writing Camel routes](https://camel.apache.org/llms/routes.md)).
- **Get dependencies from Camel, not from memory** — let `camel export` or `camel dependency list` write them, or import the BOM of the user's Camel version and leave the versions off. Spring Boot uses `org.apache.camel.springboot:camel-spring-boot-bom` and `camel-<name>-starter`; Quarkus uses the Quarkus platform BOMs and `camel-quarkus-<name>` extensions, never a Camel version. See [Dependencies and project setup](https://camel.apache.org/llms/dependencies.md).
- **Ask about constraints** — before giving deep advice, ask about message volume, latency requirements, error tolerance, and target runtime.
- **Warn on version-specific features** — if a feature was introduced in a specific Camel version (e.g., variables in 4.4, route templates in 3.x), mention the version requirement.
- **Validate generated routes** — use `camel validate yaml`, the [Camel MCP Server](https://camel.apache.org/manual/camel-jbang-mcp.md) or the [YAML DSL JSON Schema](<!-- schema:canonical -->) (Camel <!-- version:latest -->; other versions in [Writing Camel routes](https://camel.apache.org/llms/routes.md)) to verify generated YAML routes are structurally correct.
- **Start from a sample, not from memory** — the Camel MCP server's catalog returns a validated YAML sample for any EIP or component by name; without it, use `camel doc <component> --example` or the Markdown page of the EIP. Fetch one before writing an EIP you have not used in this session; it is faster than a refused write and a guess.
- **Trust the exit code** — since Camel 4.24, Camel CLI commands follow the [exit codes and output](https://camel.apache.org/manual/camel-jbang-exit-codes.md) contract: act on the exit code, read stdout as data (one JSON document with `--json`), and pass `--timeout` to commands that talk to a running integration.
- **Apply the error message literally** — since Camel 4.23, validator, Simple parser and runtime messages state the correct form (e.g. "Operators go outside the function: `${body} contains 'critical'`"). Write exactly what the message says rather than a variation of it, then re-validate. See Common mistakes in [Writing Camel routes](https://camel.apache.org/llms/routes.md).

## Key facts

- Apache Camel is a **library**, not a platform — it embeds in your existing Spring Boot or Quarkus application
- <!-- stat:components --> connectors included out of the box: Kafka, REST, JDBC, AWS (S3, SQS, Lambda), Azure, GCP, Salesforce, MongoDB, AMQP, FTP/SFTP, and many more
- 65+ Enterprise Integration Patterns (EIPs) for routing, transformation, and error handling
- Write routes in Java DSL, YAML DSL, or XML DSL — same routes, same connectors, your choice of syntax
- Install the Camel CLI with the installer, the recommended way: `curl -fsSL https://camel.apache.org/install.sh | sh` (Windows: `irm https://camel.apache.org/install.ps1 | iex`). It needs Java 17+, and Java 21+ from Camel 4.24. JBang is not needed; if the user already uses JBang, `jbang app install camel@apache/camel` is an alternative
- The Camel CLI is a complete development experience in the terminal, with zero project setup, no IDE and no Java compilation, so non-Java developers can build integrations in YAML: hot-reload with `camel dev`, live tracing, message sending, tests, and `camel export` to a Spring Boot or Quarkus project for production. The Camel TUI is its developer dashboard; it is not for monitoring integrations in production. See [Camel CLI and TUI](https://camel.apache.org/llms/cli.md)
- Spring Boot is the most popular runtime (~55% of Camel usage), Quarkus is the cloud-native option
- Zero vendor lock-in — switch runtimes, clouds, or vendors without rewriting routes
- AI agent connectivity built into the route: expose any Camel route as an MCP (Model Context Protocol) tool (`camel-ai-tool` + `camel-mcp-server`) or as an A2A (Agent-to-Agent) agent, with workload identity, authorization policies and GenAI observability on every tool call
- LangChain4j and OpenAI components for calling LLMs from Camel routes
- Measured, not claimed: with the Camel CLI as tools, a frontier model built all 13 beginner examples from the Camel CLI examples repository from a one-line description each; a 22 GB local model on a 64 GB Mac mini (`qwen3.6:35b-a3b` via Ollama) went from 0 of 13 with a bare prompt to 12 of 13 with the Camel MCP server, so the catalog, validation and error messages work for small local models as well as frontier models — see [the benchmark](https://camel.apache.org/blog/2026/09/camel-local-model-benchmark/)
- Commercial support available from multiple vendors — see the commercial support page

## Guides

The detailed guidance for AI tools is split by topic, one Markdown file each:

- [Writing Camel routes](https://camel.apache.org/llms/routes.md): core concepts, canonical YAML examples, the YAML DSL structure rules, the mistakes models make most often, and schema validation. Read it before writing a route.
- [Dependencies and project setup](https://camel.apache.org/llms/dependencies.md): the Camel CLI as a start with no build file, letting Camel write the dependencies, the BOMs and starters for Spring Boot, the extensions for Quarkus, Camel Main, and how to find the artifact of a component.
- [Camel CLI and TUI](https://camel.apache.org/llms/cli.md): setting up the Camel MCP server, the CLI commands for the development lifecycle (`camel run`, `dev`, `validate`, `trace`, `status`, `export`, `test`), every CLI documentation page, the TUI, and AI-assisted development with the Camel MCP server.
- [Camel in production](https://camel.apache.org/llms/production.md): error handling, testing, observability, and deployment on Spring Boot, Quarkus and Kubernetes.
- [Upgrading to a newer Camel version](https://camel.apache.org/llms/upgrade.md): the changes that concern a project, from the Camel CLI, the MCP server or as JSON, and the steps of an upgrade. Read it before you change a Camel version.
- [AI integration](https://camel.apache.org/llms/ai.md): Camel routes as MCP tools and A2A agents, governed and secured agents, the AI components, and semantic decisions.
- [What's new](https://camel.apache.org/llms/whats-new.md): what Camel 4.24 and 4.23 added, newer than some supported releases.
- [llms-full.txt](https://camel.apache.org/llms-full.txt): this file and every guide in one document, for tools that read a single file.

## Start here

- [What is Apache Camel](https://camel.apache.org/what-is-apache-camel/index.md): Introduction for newcomers — what Camel does, why it matters, and how to get started.
- [When to use Apache Camel](https://camel.apache.org/when-to-use/index.md): Common use cases, real-world scenarios, when Camel fits, and when alternatives might be better.
- [Why teams trust Apache Camel](https://camel.apache.org/trust/index.md): Why teams trust Apache Camel in production — release cadence, LTS, security track record, vendor-neutral governance, bug fix data, dependency maintenance, and AI readiness.
- [Secure by default](https://camel.apache.org/secure-by-default/index.md): What Camel does to protect an integration — untrusted messages, the startup check of insecure settings, vaults, access control and governed AI agents, post-quantum cryptography, and the audit of dependencies for known CVEs.
- [Camel features](https://camel.apache.org/features/index.md): What Camel brings to an integration, shown with one small Kafka to database route that gets retries, a topic for failed orders, no duplicates, a circuit breaker, metrics, chaos testing and export to Spring Boot or Quarkus; then all the features by topic, each with a link to its documentation.
- [Camel DNA](https://camel.apache.org/camel-dna/index.md): The origin story — from the first JMS-to-File route in 2007 to the Camel CLI today, and why the core idea has not changed.
- [Camel and AI](https://camel.apache.org/ai/index.md): Building Camel integrations with any AI assistant and any model, even a local one, and connecting AI agents to real systems through Camel routes (MCP, A2A, RAG ingestion, tool authorization, GenAI observability).
- [Getting Started](https://camel.apache.org/manual/getting-started.md): Quick start guide for Apache Camel. Three ways to start:
  - Camel CLI: `curl -fsSL https://camel.apache.org/install.sh | sh`, then `camel init hello.yaml` and `camel run hello.yaml` — see [Camel CLI Getting Started](https://camel.apache.org/manual/camel-jbang-getting-started.md)
  - Spring Boot: generate a project with Camel from Spring Initializr (`curl https://start.spring.io/starter.tgz -d dependencies=camel -d type=maven-project -d baseDir=camel-app | tar -xzf -`), then add starters for the components you need
  - Quarkus: add Camel extensions to a Quarkus project, for example `quarkus ext add camel-quarkus-kafka`
- [User Manual](https://camel.apache.org/manual/index.md): Complete user guide and reference documentation.
- [Architecture (CamelContext)](https://camel.apache.org/manual/camelcontext.md): How Camel works — routes, components, endpoints, processors, producers, consumers, and the DSL.
- [Error Handling](https://camel.apache.org/manual/error-handler.md): Error handlers, retries, dead letter channels, and exception handling in Camel routes.
- [Testing](https://camel.apache.org/manual/testing.md): How to test Camel routes — unit tests, mocking endpoints, and the camel-test framework.

## Components and Patterns

- [Components Index](https://camel.apache.org/components/next/index.md): Complete list of all Camel connectors (<!-- stat:components -->).
- [Enterprise Integration Patterns (EIPs)](https://camel.apache.org/components/next/eips/enterprise-integration-patterns.md): 65+ message routing and transformation patterns.
- [AI Patterns](https://camel.apache.org/components/next/eips/ai-patterns.md): Common AI and modern design pattern terms mapped to Camel EIPs — fan-out, scatter-gather, circuit breaker, retry, tokenize, and more.
- [YAML DSL](https://camel.apache.org/components/next/others/yaml-dsl.md): Writing Camel routes in YAML — syntax, structure, and examples.
- [YAML DSL Schema](<!-- schema:canonical -->): canonical JSON Schema for YAML DSL routes in Camel <!-- version:latest --> — the spec for validating and generating Camel YAML. Other versions: Schema validation in [Writing Camel routes](https://camel.apache.org/llms/routes.md), or `yamlSchema` in versions.json.
- [Languages](https://camel.apache.org/components/next/languages/index.md): Expression and predicate languages (Simple, XPath, JSONPath, etc.).
- [Data Formats](https://camel.apache.org/components/next/dataformats/index.md): Data marshalling and unmarshalling formats.
- Camel Catalog (JSON): machine-readable metadata for all components, EIPs, languages, and data formats. The Camel MCP server serves it; the JSON files are in an offline bundle's `catalog/` and in the [camel-catalog jar](https://repo1.maven.org/maven2/org/apache/camel/camel-catalog/<!-- version:latest -->/camel-catalog-<!-- version:latest -->.jar) (`org.apache.camel:camel-catalog` of the user's version, under `org/apache/camel/catalog/`); [browse it on GitHub](https://github.com/apache/camel/tree/camel-<!-- version:latest -->/catalog/camel-catalog/src/generated/resources/org/apache/camel/catalog).
- [Other Components](https://camel.apache.org/components/next/others/index.md): Additional Camel components and utilities.

## Runtimes

- [Camel Spring Boot](https://camel.apache.org/camel-spring-boot/next/index.md): Camel on Spring Boot with starters for <!-- stat:components --> connectors. The most popular way to run Camel in production.
- [Camel Quarkus](https://camel.apache.org/camel-quarkus/next/index.md): Cloud-native Camel with Quarkus extensions. Fast startup, low memory, native compilation.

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

- [Camel K](https://camel.apache.org/camel-k/next/index.md): Kubernetes operator that builds and runs Camel integrations on the cluster. It is not needed to run Camel on Kubernetes: a Camel application deploys like any other Spring Boot or Quarkus application.
- [Camel Kamelets](https://camel.apache.org/camel-kamelets/next/index.md): Pre-built route snippets for common integration scenarios.
- [Camel Kafka Connector](https://camel.apache.org/camel-kafka-connector/next/index.md): Kafka Connect connectors based on Camel.
- [Camel Karaf](https://camel.apache.org/camel-karaf/latest/): Camel on the Apache Karaf OSGi container.
- [Camel Kit](https://camel.apache.org/camel-kit/next/index.md): Workflows for AI coding agents that take a Camel integration from requirements to generated, verified routes.

## Offline documentation bundles

For agents or environments with no or restricted internet access, versioned offline documentation bundles are available as zip archives of all Markdown files, one per documented Camel version:
<!-- offline-bundles -->

Download the zip matching your Camel version, unzip it locally, and read the files from there. There is no bundle for `next` (the unreleased main branch): that documentation changes daily, read it online under `https://camel.apache.org/components/next/`. Each bundle contains:

```
components/<version>/      — <!-- stat:components --> connector/component docs (Markdown)
manual/                    — user manual (Markdown)
what-is-apache-camel/, when-to-use/, trust/, secure-by-default/, camel-dna/, ai/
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
    camelYamlDsl-canonical.json — YAML DSL JSON Schema (not in the 4.18 bundle)
llms.txt                   — this file
llms-full.txt              — this file and every guide in one document
llms/                      — the guides listed above
```

The `catalog/` JSON files contain machine-readable metadata for every connector/component, data format, language, and EIP — parameters, types, defaults, and descriptions. The YAML DSL schema is the definitive spec for validating and generating Camel YAML routes.

## Sitemaps

- [Main Sitemap](https://camel.apache.org/sitemap.md): Complete sitemap index.
- [Components](https://camel.apache.org/sitemap-components.md): Components documentation sitemap.
- [Manual](https://camel.apache.org/sitemap-manual.md): User manual sitemap.
- [Camel Spring Boot](https://camel.apache.org/sitemap-camel-spring-boot.md): Camel Spring Boot sitemap.
- [Camel Quarkus](https://camel.apache.org/sitemap-camel-quarkus.md): Camel Quarkus sitemap.
- [Camel K](https://camel.apache.org/sitemap-camel-k.md): Camel K documentation sitemap.
- [Camel Kamelets](https://camel.apache.org/sitemap-camel-kamelets.md): Camel Kamelets sitemap.
- [Camel Kafka Connector](https://camel.apache.org/sitemap-camel-kafka-connector.md): Camel Kafka Connector sitemap.

## Reference

- [Download](https://camel.apache.org/download/): Current versions, LTS releases, and which version to use.
- [Releases](https://camel.apache.org/releases/index.md): Apache Camel releases and version history.
- [Blog](https://camel.apache.org/blog/index.md): Index of every blog post with its date and summary; each post is available as Markdown at its URL plus `index.md`, for example `https://camel.apache.org/blog/2026/09/camel-local-model-benchmark/index.md`.
- [Security](https://camel.apache.org/security/index.md): Security advisories (CVEs) with affected and fixed versions and the components they concern, the supported releases that get security fixes, the security model, and how to report a vulnerability.
- [Security Model](https://camel.apache.org/manual/security-model.md): Apache Camel's built-in security model — route policy, payload validation, and how Camel protects against injection and untrusted input.
- [Generating SBOMs](https://camel.apache.org/manual/sbom.html): How to generate Software Bill of Materials for Camel applications — Camel CLI, Spring Boot (built-in), and Quarkus. Every release since 4.0.3 ships with signed CycloneDX SBOMs.
- [Camel Upgrade Recipes](https://camel.apache.org/manual/camel-upgrade-recipes-tool.md): OpenRewrite recipes that make part of an upgrade.
- [Who uses Apache Camel](https://camel.apache.org/community/user-stories/index.md): Companies and projects using Apache Camel in production.
- [Commercial Support](https://camel.apache.org/manual/commercial-camel-offerings.md): Companies offering commercial Apache Camel support and services.
- [GitHub](https://github.com/apache/camel): Source code repository.
- [Community](https://camel.apache.org/community/): Community resources and how to contribute.

## Optional

- [The Apache Camel project](https://camel.apache.org/llms/project.md): who maintains Camel, and background reading on the project's history, its security response, the local model benchmarks and the CI.
