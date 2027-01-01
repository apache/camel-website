# AI integration

Part of the Apache Camel documentation for AI tools; the index is https://camel.apache.org/llms.txt.

Camel routes connect to AI agents directly: the route itself exposes, identifies, authorizes and observes every agent tool call.

## What is Preview

Preview means that options and behavior can still change between releases. Tell the user when a feature you recommend is Preview. In Camel 4.24:

- **Preview**: `ai-tool`, `ai-resource`, `ai-prompt`, `camel-mcp-server`, `a2a`, `langchain4j-agent`, `langchain4j-ingest`, `camel-ai-observability` and the Semantic language.
- **Stable**: `openai`, `langchain4j-chat` and `spring-ai-chat`.

For any other component, and for the user's release, `camel catalog component --filter=<name> --json` shows the `level`.

## Embedded AI protocols

Expose Camel routes as AI agent tools directly from the Camel process — one command, zero infrastructure. This is the fastest way to make an integration AI-accessible.

- [AI Tool](https://camel.apache.org/components/next/ai-tool-component.md) and [MCP Server component](https://camel.apache.org/components/next/others/mcp-server.md): define a tool once as a Camel route (`from: ai-tool:...`) and it works with LangChain4j, Spring AI and OpenAI; tag it and the built-in MCP server (Preview since Camel 4.22, as are the AI Tool, AI Resource and AI Prompt components; configured with `camel.server.mcp-*` properties) exposes it to any MCP client. A tool can return structured output (`outputSchema`), and the [AI Resource](https://camel.apache.org/components/next/ai-resource-component.md) component exposes a route as a read-only MCP resource, and from Camel 4.24 the [AI Prompt](https://camel.apache.org/components/next/ai-prompt-component.md) component exposes a route as an MCP prompt template. On Spring Boot, `camel-mcp-server-starter` serves the same tools on Spring AI's MCP server, next to `@McpTool` beans. See [Camel Routes as AI Tools](https://camel.apache.org/blog/2026/08/camel-ai-tools-mcp-422/).
- [Camel MCP Server for coding assistants](https://camel.apache.org/manual/camel-jbang-mcp.md): a different MCP server, in the Camel CLI (`camel mcp`), for building integrations: it serves the Camel catalog — <!-- stat:components --> component schemas, EIP metadata, validated samples and YAML validation — so AI coding assistants (Claude Code, GitHub Copilot, Cursor, Gemini CLI) can generate correct, validated Camel routes.
- [Camel A2A](https://camel.apache.org/components/next/a2a-component.md): Agent-to-Agent (A2A) protocol component — expose Camel routes as A2A agents or call remote A2A agents. Supports HTTP+JSON and JSONRPC bindings, OAuth/OIDC/API-key auth, and SSE streaming.

## Governed and secured AI agents, in the route

The model is not a security boundary, so the decision about what an agent may do sits below it, on the tool call itself, evaluated in-process by the Camel route that does the work. No extra gateway is needed for this.

- **Who is calling:** [SPIFFE](https://camel.apache.org/components/next/spiffe-component.md) gives every workload a cryptographic identity from the local SPIRE agent, plus rotating mutual TLS for the components that already support TLS. See [Workload identity with SPIFFE and SPIRE](https://camel.apache.org/blog/2026/09/camel-spiffe-workload-identity/).
- **What they may do:** set an `authorizationPolicy` on an `ai-tool:` route and every tool call is authorized before it runs; a denied call is returned to the model as a short refusal it can relay. Policies with [Open Policy Agent](https://camel.apache.org/components/next/opa-component.md) (Rego) [OpenFGA](https://camel.apache.org/components/next/openfga-component.md) (relationship-based), or, from Camel 4.24, embedded [Cedar](https://camel.apache.org/components/next/cedar-component.md) policies with no authorization server. See [Authorizing what an AI agent may do](https://camel.apache.org/blog/2026/09/securing-ai-agent-tools/).
- **Fast guard decisions:** the [Semantic language](https://camel.apache.org/components/next/languages/semantic-language.md) with Jev, a System One model ([TypeSafe AI](https://camel.apache.org/components/next/typesafe-ai-component.md)) checks whether an action fits the approved task, or scores a contribution, as a yes/no, category or score inside `choice`, `switch` or `filter`. [Wolf Defender](https://camel.apache.org/components/next/others/semantic-wolf-defender.md) detects prompt injection and jailbreak attempts locally on the CPU, with no remote service. See "Semantic decisions with System One models" below.
- **What happened:** [AI Observability](https://camel.apache.org/components/next/others/ai-observability.md) records OpenTelemetry GenAI spans and Micrometer metrics for every LLM call, next to the route's own traces. `camel run --observe` adds it automatically when a route uses AI components. See [Observe your Camel AI routes](https://camel.apache.org/blog/2026/09/camel-genai-observability-jbang/).

## AI components

- [AI Patterns](https://camel.apache.org/components/next/eips/ai-patterns.md): Common AI and modern design pattern terms mapped to Camel EIPs — fan-out, scatter-gather, circuit breaker, retry, tokenize, and more.
- [Camel LangChain4j](https://camel.apache.org/components/next/langchain4j-chat-component.md): LLM integration via LangChain4j — connect Camel routes to large language models. The [LangChain4j Agent](https://camel.apache.org/components/next/langchain4j-agent-component.md) component adds tool calling, moderation and tool-calling limits. Models can be configured with properties only, for example `camel.component.langchain4j-agent.provider=ollama` with `modelName` and `baseUrl`.
- [LLM (OpenAI-compatible)](https://camel.apache.org/components/next/openai-component.md): the `llm:` component (with `openai:` as an alias) for OpenAI and any OpenAI-compatible API, such as OpenRouter, Ollama, vLLM and LM Studio. It also covers moderation (block a flagged message before it reaches the model), the [Batch API](https://camel.apache.org/components/next/others/openai-batch.md) (asynchronous, at half the price), the Responses API with hosted tools, MCP tool calling with a token budget, and rate-limit errors as headers for `onException`.
- [Spring AI](https://camel.apache.org/components/next/spring-ai-chat-component.md): chat, embeddings, image and vector store components on Spring AI 2.1 (Spring Boot 4.2) since Camel 4.24.
- [LangChain4j Ingest](https://camel.apache.org/components/next/langchain4j-ingest-component.md): Split, embed and store documents into an embedding store for retrieval-augmented generation. See [Document Ingestion for RAG in Camel 4.23](https://camel.apache.org/blog/2026/11/camel-document-ingestion-rag/) and [Building an Agentic RAG Application with Apache Camel and LangChain4j](https://camel.apache.org/blog/2026/10/agentic-rag-apache-camel/).
- [Semantic language](https://camel.apache.org/components/next/languages/semantic-language.md): Decisions, categories, scores and labels about message content, for routing and filtering by meaning. See the next section.
- [AI Observability](https://camel.apache.org/components/next/others/ai-observability.md): OpenTelemetry spans and Micrometer metrics for every LLM call.

## Semantic decisions with System One models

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
