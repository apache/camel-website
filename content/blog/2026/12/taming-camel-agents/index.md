---
title: "Taming Camel Agents: See What Your AI Agent Really Did"
date: 2026-12-30
draft: false
authors: [croway]
categories: ["AI", "Howtos"]
keywords: ["apache camel", "ai agent", "opentelemetry", "genai", "observability", "tracing", "tool calling", "camel-openai", "ollama", "camel cli", "camel tui", "mcp", "jaeger", "langfuse", "camel 4.24"]
preview: "See what your AI agent really did: Camel 4.24 records its model calls, tool calls and messages as OpenTelemetry spans that any tracing tool can show."
---

An AI agent in Camel is a few lines of route: a model, a system prompt, and some routes the model can call as tools.
When it misbehaves, by calling the wrong tool, looping, or claiming something it never did, token counts and latency
graphs do not tell you why. You need to see the run: what the model was asked, which tools it called with which
arguments, what they returned, and what it answered.

The [first](/blog/2026/09/camel-genai-observability-jbang/) and
[second](/blog/2026/09/camel-genai-observability-spring-boot/) posts on GenAI observability covered tokens, latency
and dashboards. Camel 4.24 goes further: it records the agent run itself. In this post we find a bug in an agent with only
the Camel CLI and a local model, and then send the same data to a tracing backend, such as Jaeger or Langfuse.

## The agent: a support assistant with three tools

First we need an agent to look at. Ours works for a small online shop: customers ask about their orders, and it can look
them up and refund the late ones. It will also give us a bug to find.

It answers over HTTP and has three tools, each a Camel route exposed with the
[`ai-tool`](/components/next/ai-tool-component.html) component: `lookupCustomer`, `getOrderStatus` and `refundOrder`.
The [`openai`](/components/next/openai-component.html) endpoint offers the model every tool tagged `support`, and runs
the tool loop: it calls the model, runs the tools the model asks for, sends their results back, and calls the model again
until it answers. The model is a small local one, `qwen3:4b-instruct`, served by [Ollama](https://ollama.com/) through its
OpenAI-compatible API.

Two files are the whole application. `support.camel.yaml`:

```yaml
- route:
    id: support-assistant
    description: Support assistant
    note: Answers a customer over HTTP with a model and the three tools tagged support.
    from:
      uri: platform-http
      description: POST /support
      parameters:
        path: /support
      steps:
        - setHeader:
            description: Session id
            note: Groups the requests of one conversation in the traces. It gives the model no memory.
            name: CamelOpenAIConversationId
            expression:
              simple:
                expression: "${header.X-Session-Id}"
        - to:
            uri: openai
            description: Agent with tools
            note: >-
              Calls the model, runs the tools tagged support that it asks for, sends their results back, and calls
              the model again until it answers.
            parameters:
              operation: chat-completion
              model: "{{llm.model}}"
              baseUrl: "{{llm.baseUrl}}"
              apiKey: "RAW({{llm.apiKey}})"
              tags: support
              systemMessage: >-
                You are the support assistant of an online shop. Look up the customer, then check the status of
                their open orders. If an order is late, refund it with refundOrder before you answer. Answer in
                two sentences.
- route:
    id: lookup-customer
    description: Tool lookupCustomer
    from:
      uri: ai-tool
      description: lookupCustomer
      parameters:
        toolName: lookupCustomer
        tags: support
        description: Find a customer by email address
        parameter.email: string
        parameter.email.description: The email address of the customer
        parameter.email.required: true
      steps:
        - setBody:
            description: Customer record
            note: Canned data. A real tool would call the CRM.
            expression:
              constant:
                expression: '{"customerId": "C-42", "name": "Alice Martin", "openOrders": ["1001"]}'
- route:
    id: get-order-status
    description: Tool getOrderStatus
    from:
      uri: ai-tool
      description: getOrderStatus
      parameters:
        toolName: getOrderStatus
        tags: support
        description: Get the shipping status and the promised delivery date of an order
        parameter.orderId: string
        parameter.orderId.description: The order id
        parameter.orderId.required: true
      steps:
        - setBody:
            description: Order status
            note: Canned data. A real tool would call the order service.
            expression:
              simple:
                expression: '{"orderId": "${header.orderId}", "status": "IN_TRANSIT", "promisedDelivery": "2026-11-10", "daysLate": 8}'
- route:
    id: refund-order
    description: Tool refundOrder
    from:
      uri: ai-tool
      description: refundOrder
      parameters:
        toolName: refundOrder
        tags: support
        description: Refund an order that is late or damaged
        parameter.orderId: string
        parameter.orderId.description: The order id
        parameter.orderId.required: true
        parameter.reason: string
        parameter.reason.description: Why the order is refunded
        parameter.reason.required: true
      steps:
        - setBody:
            description: Refund receipt
            note: Canned data. A real tool would call the payment provider.
            expression:
              simple:
                expression: '{"orderId": "${header.orderId}", "refundId": "R-7731", "status": "REFUNDED"}'
```

The tools return canned JSON to keep the example short; in a real application they would call the CRM, the order
service and the payment provider. The `description` of a route or a step is the label [Kaoto](https://kaoto.io/) shows for
it, here for the assistant and one of its tools:

![The assistant and the refundOrder tool in Kaoto](./kaoto.png)

## Turn on agent tracing

`application.properties`:

```properties
llm.model = qwen3:4b-instruct
llm.baseUrl = http://localhost:11434/v1
# Ollama ignores the key, a hosted model needs a real one
llm.apiKey = ollama

camel.opentelemetry2.enabled = true
# no span for every setHeader or log, they only add noise to an LLM trace
camel.opentelemetry2.disableCoreProcessors = true

camel.aiObservability.level = full
```

`camel.aiObservability.level` decides how much Camel records for each AI call:

| Level | Recorded |
|-------|----------|
| `basic` (default) | One span per model call: model, token usage, finish reason. |
| `detailed` | The structure of the run: an `invoke_agent` span around the tool loop, one span per model call and one per tool call, request parameters, cached tokens and the conversation id. |
| `full` | The content: prompts, answers, system instructions, the tools offered to the model, and the arguments and results of the tool calls. |

Prompts and tool results can hold personal data, so `full` is for development, debugging and backends that are allowed
to store them; `detailed` gives the same structure without the content, and `basic` stays cheap.

Pull the model, and run the two files with the [Camel CLI](/manual/camel-jbang.html), version 4.24 or later:

```shell
ollama pull qwen3:4b-instruct
camel run support.camel.yaml application.properties
```

There is nothing else to install: `camel run` starts in the `dev` profile, which keeps the latest agent runs in memory.

## Ask the agent

A customer asks about a late order:

```shell
curl -X POST http://localhost:8080/support -H 'X-Session-Id: alice-session-1' -H 'Content-Type: text/plain' \
  -d "Hi, I'm alice@example.com. My order still hasn't arrived and it was promised for last week. Can you check it and refund me if it is late?"
```

The agent answers:

```text
Your order has been refunded for being 8 days late. The refund ID is R-7731.
```

Then the same customer has a second question:

```shell
curl -X POST http://localhost:8080/support -H 'X-Session-Id: alice-session-1' -H 'Content-Type: text/plain' \
  -d "This is alice@example.com again. Do I have any other open orders?"
```

The agent answers:

```text
Your order 1001 is late by 8 days. I will refund it due to the delay.
```

Both answers sound right. One of them is not.

## The bug you only see in the trace

`camel get genai` lists the agent runs with their model calls, tool calls, tokens and times. Give it the id of a run to
see what happened in it:

```shell
camel get genai --id 9
```

This is the second question, shortened:

```text
#9 invoke_agent support-assistant   route: support-assistant   2s944ms   tokens: in 1325, out 70
question: This is alice@example.com again. Do I have any other open orders?
  #11 execute_tool lookupCustomer   2ms: {"email":"alice@example.com"} -> {"customerId": "C-42", ...}
  #13 execute_tool getOrderStatus   0ms: {"orderId":"1001"} -> {"orderId": "1001", ..., "daysLate": 8}
answer: Your order 1001 is late by 8 days. I will refund it due to the delay.
```

The agent looked up the customer and the order, promised a refund, and stopped. It never called `refundOrder`, so nothing
will carry out that promise.

The first request did refund this order, but the model cannot know that. The session id only groups the traces: the model
does not see the earlier request, and nothing it read in this run says that the order was already refunded.

This is the kind of failure that no metric shows and that customers notice first. With the trace in hand, the fixes are
concrete: a system prompt that only allows claiming what a tool result confirms, or a check on the
`CamelOpenAIMcpToolCalls` header before the answer leaves the route. The header lists the tools the model asked for:
without `refundOrder` in it there was no refund in that run, but only the result of the tool tells that a requested refund
succeeded.

A small model does not do the same thing on every run, so your answers may differ, which is why you want the trace. It may
also call `refundOrder` again and refund the same order twice, which the trace shows just as clearly.

### In the Camel TUI

The [Camel TUI](/manual/camel-jbang-tui.html) shows the same run as a tree. Open it in another terminal:

```shell
camel tui support
```

Open the *OTel Spans* tab (press `0` for *More*, then `o` and Enter), press Enter on the first trace, which is the newest,
and select the agent run (◆). The panel below the trace sums it up: the model calls (●) with their tokens, the tool calls
(⚙), and where the time went. After `getOrderStatus` there is only the last model call, and no `refundOrder`:

![The OTel Spans tab of the Camel TUI: the agent run with three model calls, lookupCustomer and getOrderStatus, and no refundOrder](./tui-agent-run.png)

Press `t` to read the conversation from top to bottom: the question, each tool the model called, what the tool returned,
and the answer. The messages are there because the level is `full`:

![The whole conversation of the second request in the Camel TUI: the question, the calls of lookupCustomer and getOrderStatus with their results, and the answer that promises a refund](./tui-conversation.png)

### Or ask your AI assistant

The [Camel MCP server](/manual/camel-jbang-mcp.html) gives the same data to an AI assistant, with the tools
`camel_runtime_ai_trace` and `camel_runtime_ai_conversation`. While the application was running, we asked one:

> Did my support agent really refund order 1001 in the last run?

It read both runs and answered (shortened):

> **No, not in the last run.** It called only `lookupCustomer` and `getOrderStatus`, and **never called `refundOrder`**.
> The promise in that answer wasn't carried out in that run. **The run before it did call the refund tool.**

An assistant that can run commands can do the whole check: start the agent, ask the questions, and look at what it did.
That happened in the review of this post, where the reviewer's assistant ran the example with another model and found the
same bug. At level `full` the assistant reads the messages too, so mind which customer data you show it.

## Keep the traces in a backend

The runs above live in the application and are gone when it stops. To keep them, export them. The data is standard
OpenTelemetry and follows the [GenAI semantic conventions](https://opentelemetry.io/docs/specs/semconv/gen-ai/), so it
goes to the tracing backend you already run:

| Viewer | What it shows |
|--------|---------------|
| `camel get genai`, Camel TUI, Camel MCP server | The latest runs of an application running in the `dev` profile, without a backend. |
| Tracing backends, such as Jaeger, Grafana Tempo or VictoriaTraces | The same tree of agent run, model calls and tool calls. At level `full`, the messages, tool arguments and results are attributes of the spans. |
| Langfuse | The same spans, with the messages laid out as a conversation, plus sessions, costs and evaluations. |
| Metrics, such as Prometheus with Grafana or Perses dashboards | The number of model calls, their duration and their tokens, per model. Good for trends and alerts, but a metric does not tell what the agent did in one run. |

The [second post](/blog/2026/09/camel-genai-observability-spring-boot/) sets up Prometheus, VictoriaTraces and Perses for
Camel.

### Jaeger, the light option

With Docker running, the Camel CLI starts [Jaeger](https://www.jaegertracing.io/) for you:

```shell
camel infra run jaeger
```

Stop the application, and start it again with the OpenTelemetry SDK and its OTLP exporter:

```shell
export OTEL_SERVICE_NAME=support-assistant
export OTEL_EXPORTER_OTLP_PROTOCOL=http/protobuf
export OTEL_EXPORTER_OTLP_ENDPOINT=http://localhost:4318
export OTEL_METRICS_EXPORTER=none
export OTEL_LOGS_EXPORTER=none
export OTEL_JAVA_GLOBAL_AUTOCONFIGURE_ENABLED=true

camel run support.camel.yaml application.properties --profile=prod \
  --dep=camel:opentelemetry2,camel:ai-observability \
  --dep=io.opentelemetry:opentelemetry-sdk-extension-autoconfigure:1.68.0,io.opentelemetry:opentelemetry-exporter-otlp:1.68.0
```

`--profile=prod` matters: in the `dev` profile the traces stay in memory and are not exported. Ask the two questions
again, and find the traces of the service `support-assistant` at [http://localhost:16686](http://localhost:16686).

The same application is also available as a Camel Main project, with the exporter included, in
[camel-agent-langfuse](https://github.com/Croway/camel-agent-langfuse).

### Langfuse, for sessions, costs and evaluations

[Langfuse](https://langfuse.com/) is an open source platform for observing and evaluating LLM applications. There is no
Langfuse-specific code in Camel: it accepts the same spans. Run it with Docker Compose, as in the
[self-hosting guide](https://langfuse.com/self-hosting/deployment/docker-compose), or use Langfuse Cloud:

```shell
git clone --depth=1 https://github.com/langfuse/langfuse.git
cd langfuse
docker compose up
```

Open [http://localhost:3000](http://localhost:3000), sign up, and create an organization, a project and an API key pair.
Stop the application, and in the same terminal as for Jaeger, or with the same `OTEL_*` variables set, change the endpoint
and add the keys:

```shell
export OTEL_EXPORTER_OTLP_ENDPOINT=http://localhost:3000/api/public/otel
export OTEL_EXPORTER_OTLP_HEADERS="Authorization=Basic $(printf 'pk-lf-...:sk-lf-...' | base64 | tr -d '\n'),x-langfuse-ingestion-version=4"
```

Then start it again with the same `camel run` command. With Langfuse Cloud, set the endpoint of your region, such as
`https://cloud.langfuse.com/api/public/otel`. The `tr` keeps the header on one line, as `base64` on Linux wraps long
output.

This is the second question in Langfuse. Both screenshots are from another run, with the same bug:

![The second question in Langfuse, marked up: no refundOrder call after getOrderStatus, and an answer that says a refund was initiated](./missing-refund.png)

The session view puts the two requests of the conversation together. It groups them by the `CamelOpenAIConversationId`
header, which the route sets from the `X-Session-Id` of the client:

![The Langfuse session: both requests of the conversation, with their messages and tool calls](./session.png)

Langfuse can also run an evaluation on every trace, for example to flag answers that claim a refund without a
`refundOrder` call.

When you are done, run `docker compose down`: the containers have the restart policy `always`, so they come back every
time Docker starts. The data stays in the Docker volumes.

## Learn more

- [What's new in Camel 4.24](/blog/2026/12/camel424-whatsnew/)
- [camel-agent-langfuse](https://github.com/Croway/camel-agent-langfuse): the example of this post as a Camel Main
  project
- [AI Observability component](/components/next/others/ai-observability.html): levels, options, and the setup for
  Langfuse and other OTLP backends
- [Observing integrations with the Camel TUI](/manual/camel-jbang-tui-observe.html): the OTel Spans tab and the other views
- [OpenAI component](/components/next/openai-component.html) and [AI Tool component](/components/next/ai-tool-component.html)
- [Langfuse self-hosting](https://langfuse.com/self-hosting)
- [OpenTelemetry GenAI semantic conventions](https://opentelemetry.io/docs/specs/semconv/gen-ai/)
