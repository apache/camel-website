---
title: "Camel and AI"
description: "Apache Camel and AI: build integrations with any AI assistant and any model, even a local one, checked against the Camel catalog; and connect AI agents to real systems through Camel routes, with MCP, A2A, RAG ingestion, tool authorization and GenAI observability."
# The Markdown copy (ai/index.md, for AI tools) is rendered by
# layouts/ai/list.markdown.md
outputs: [html, rss, markdown]
keywords:
- apache camel
- ai
- ai agents
- mcp
- a2a
- llms.txt
- rag
- local models
- camel kit
lead: >-
  Build Camel integrations with the coding assistant and model you already use, even a local
  model, with the Camel CLI as the agent's fast feedback loop. And give AI agents a safe way to
  reach real systems: through Camel routes.
# Two groups, in the order most teams need them: building with AI is where the work is today;
# agents acting on real systems is the runtime side. `status` is the first release from the Camel
# catalog (`camel catalog component --json`), with no support level: a Preview mark reads as beta
# software, so the cards leave it out (Dec 2026); leave `status` out for a capability that is not
# one component. Kaoto, Camel Kit, the CLI and the TUI are named as
# equals (#2011).
#
# `diagram` fills the right of the page top, beside the hero and the why: the two groups as two
# lanes, in the page's order, each linking to its group. A step's `via` labels the arrow into it;
# {components} prints the connector figure from data/home.yaml. A Camel step has `camel: true`.
diagram:
  caption: Two ways Camel works with AI
  lanes:
    - tag: Coding
      title: Build with AI
      href: "#ai-build"
      steps:
        - name: Your AI assistant
          note: the harness and model you know, even a local one
        - via: writes a route
          name: Camel CLI
          note: validate · run · test, in seconds
          camel: true
      loop: The agent reads what went wrong and fixes it, until the route works.
    - tag: Runtime
      title: Connect AI agents
      href: "#ai-agents"
      steps:
        - name: AI agent
          note: any framework, any model
        - via: calls a route as its tool
          name: Camel route
          note: retries · ordering · security · audit
          camel: true
        - via: "{components} connectors"
          name: Real systems
          note: Kafka, databases, SaaS, files
build:
  title: Build with AI
  lead: >-
    Your agent writes a route, and the Camel CLI checks, runs and tests it in seconds. The agent
    sees what went wrong and fixes it, again and again, until the route works. What changes with
    each release (versions, options) comes from Camel when the agent runs, not from the model's
    training. That is why a local model works too.
  cards:
    - id: any-ai
      title: Any AI, any tool
      body: >-
        Keep the assistant, the harness and the model you know. llms.txt and a Markdown copy of
        every page tell any assistant how to write Camel routes. A local model on your own machine
        works too: one week of fixes in Camel took a new local model from 74 to 93 percent on our
        benchmark.
      url: /blog/2026/12/camel-local-model-benchmark-round-5/
      link: Read the benchmark
    - id: cli
      title: The Camel CLI is all it needs
      body: >-
        Agents are good at the shell. With plain Camel CLI commands an agent looks up a component
        (`camel doc`, `camel catalog`), checks a route (`camel validate`), runs it and reads what
        happened (`camel run`, `camel status`, `camel trace`), and combines the commands in bash
        or Python as it likes. Nothing else to install: `camel doc --json` gives the same
        documentation as the MCP server. And they are the commands you use too: try Camel the
        same way, and let the agent show you what it ran, so you learn the CLI as it works.
      url: /manual/camel-jbang.html
      link: The Camel CLI
    - title: A fast feedback loop
      body: >-
        Since Camel 4.24 a CLI command takes about 100 ms, with JSON output and documented exit
        codes, so an agent can run it 50 times in a task without waiting. `camel test run` runs
        Citrus tests written in YAML next to your routes: no Java, Maven or JUnit.
      url: /blog/2026/12/camel-cli-424/
      link: Read more
    - title: Or the Camel MCP server
      body: >-
        MCP is welcome, not required. If your tool works best with MCP, `camel mcp` gives it the
        same catalog: component schemas, EIPs, validated samples and YAML validation. It needs
        JBang for now.
      url: /manual/camel-jbang-mcp.html
      link: Set it up
    - title: Camel Kit
      body: >-
        Guides your coding assistant from requirements and design to tested routes, and migrates
        MuleSoft, BizTalk and older Camel projects to Camel 4.
      url: /camel-kit/next/
      link: Read the docs
    - title: Your tools, side by side
      body: >-
        Kaoto, Camel Kit, the Camel CLI and the Camel TUI all build on the same Camel catalog.
        Use the one you like, or several.
      url: /tooling/
      link: See the tools
    - title: Upgrade with AI
      body: >-
        Every release has a detailed upgrade guide, written for people and AI agents. Point an
        agent at the guides between your release and the new one: it does the work, and you
        review it.
      url: /manual/migration-and-upgrade.html
      link: The upgrade guides
    - title: Hardened with AI
      body: >-
        For Camel 4.22 a frontier AI model reviewed the code and found 165 bugs, and all of them
        were fixed. Since 4.24 an AI can run chaos experiments on your routes while you develop
        them (Preview).
      url: /blog/2026/07/camel-not-afraid-of-ai/
      link: Read the story
agents:
  title: Connect AI agents to real systems
  lead: >-
    New in the latest Camel releases: each card says which version it arrived in.
  cards:
    - id: runtimes
      wide: true
      title: One AI layer for every runtime
      status: since 4.22
      body: >-
        Camel's AI layer works the same on Spring Boot, Quarkus and Camel Main. Define tools,
        resources and prompts once as Camel routes: they work with LangChain4j and with Spring AI,
        and the Camel MCP server serves them with each runtime's own MCP stack (Spring AI on Spring
        Boot, the Quarkus MCP server on Quarkus). Change the runtime or the AI framework, and your
        tools stay the same.
      url: /blog/2026/08/camel-ai-tools-mcp-422/
      link: Read more
    - title: Routes as AI tools
      status: since 4.22
      body: >-
        Define a tool once as a Camel route. It works with LangChain4j, Spring AI and OpenAI, and
        the MCP server exposes it to any MCP client.
      url: /blog/2026/08/camel-ai-tools-mcp-422/
      link: Read more
    - title: Agent to agent (A2A)
      status: since 4.21
      body: >-
        Expose a route as an agent, and call remote agents with the Agent2Agent protocol.
        Coordinate several agents with patterns you know: split, aggregate, retry.
      url: /components/next/a2a-component.html
      link: Read more
    - title: RAG ingestion
      status: since 4.23
      body: >-
        Turn a folder, an S3 bucket or a Kafka topic into a knowledge base: parse, split, embed
        and store documents with the langchain4j-ingest component and four Kamelets.
      url: /blog/2026/11/camel-document-ingestion-rag/
      link: Read more
    - title: Authorize each tool call
      status: since 4.23
      body: >-
        The model is not a security boundary. SPIFFE says who is calling, and OPA or OpenFGA
        what they may do, checked on every tool call.
      url: /blog/2026/09/securing-ai-agent-tools/
      link: Read more
    - title: See what the model did
      status: since 4.23
      body: >-
        OpenTelemetry spans and Micrometer metrics for the LLM calls in your routes: which model,
        how many tokens, how long it took.
      url: /blog/2026/09/camel-genai-observability-jbang/
      link: Read more
    - title: 40+ AI components
      body: >-
        LLMs through OpenAI, LangChain4j and Spring AI, vector stores, and speech, vision and
        language services, most of them Stable.
      url: /components/latest/ai-summary.html
      link: See them all
---

## Why Camel for AI agents

An AI agent that connects systems on the spot, with code it writes while it runs, has no proven
way to handle errors, retries, ordering, security or audit. A Camel route has all of them: the
Enterprise Integration Patterns and {{< stat "components" >}} connectors have run in production
since 2007. Give the agent a Camel route as its tool, and the integration work is done the way
your other integrations do it.

Camel is the engine under your tools, not another platform to run. Nothing Camel-specific has to
be installed: it uses what you already have, such as SPIFFE, OPA and OpenTelemetry.
