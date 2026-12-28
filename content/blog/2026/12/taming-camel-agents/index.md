---
title: "Taming Camel Agents: See What Your AI Agent Really Did"
date: 2026-12-28
draft: false
authors: [croway]
categories: ["AI", "Howtos"]
keywords: ["apache camel", "ai agent", "langfuse", "opentelemetry", "genai", "observability", "tracing", "tool calling", "camel-openai", "ollama", "camel tui", "camel 4.24"]
preview: "See what your AI agent really did: Camel 4.24 records its model calls, tool calls and messages as OpenTelemetry spans that any tracing tool can show."
---

An AI agent in Camel is a few lines of route: a model, a system prompt, and some routes the model can call as tools.
When it misbehaves, by calling the wrong tool, looping, or claiming something it never did, token counts and latency
graphs do not tell you why. You need to see the run: what the model was asked, which tools it called with which
arguments, what they returned, and what it answered.

The [first](/blog/2026/09/camel-genai-observability-jbang/) and
[second](/blog/2026/09/camel-genai-observability-spring-boot/) posts on GenAI observability covered tokens, latency
and dashboards. Camel 4.24 goes further: it records the agent run itself, as OpenTelemetry spans that any tracing backend
can show. This post looks at them in Langfuse, which is made for LLM traces, and in the Camel TUI, which needs no backend.

## What is Langfuse?

[Langfuse](https://langfuse.com/) is an open source platform for observing and evaluating LLM applications and agents.
It shows each request as a trace of model calls and tool calls with their inputs and outputs, groups the requests of a
conversation into sessions, and adds cost tracking, evaluations and prompt management on top. It runs as Langfuse Cloud
or on your own machines.

Langfuse accepts OpenTelemetry traces and understands the
[OpenTelemetry GenAI semantic conventions](https://opentelemetry.io/docs/specs/semconv/gen-ai/), which is what Camel
records. There is no Langfuse-specific code in Camel: the same spans go to any OTLP backend, as
[shown below](#not-only-langfuse).

## Install Langfuse

The quickest way is Docker Compose, as in the
[Langfuse self-hosting guide](https://langfuse.com/self-hosting/deployment/docker-compose):

```shell
git clone --depth=1 https://github.com/langfuse/langfuse.git
cd langfuse
docker compose up
```

Open [http://localhost:3000](http://localhost:3000), sign up, create an organization and a project, and create an API
key pair (`pk-lf-...` and `sk-lf-...`) in the project settings. With Langfuse Cloud, the steps are the same.

The containers have the restart policy `always`, so they come back every time Docker starts. When you are done, remove
them with `docker compose down`; the data stays in the Docker volumes.

## The agent: a support assistant with three tools

The assistant of an online shop answers customers over HTTP. It has three tools, each a Camel route exposed with the
[`ai-tool`](/components/next/ai-tool-component.html) component: `lookupCustomer`, `getOrderStatus` and `refundOrder`.
The [`openai`](/components/next/openai-component.html) endpoint offers the model every tool tagged `support`, and runs
the tool loop: it calls the model, runs the tools the model asks for, sends their results back, and calls the model again
until it answers. The model is a small local one, `qwen3:4b-instruct`, served by [Ollama](https://ollama.com/) through its
OpenAI-compatible API.

The two files below are the whole application. They are also available exported to a Camel Main project, ready to build
and run, in [camel-agent-langfuse](https://github.com/Croway/camel-agent-langfuse).

`support.camel.yaml`:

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
            note: Requests with the same X-Session-Id end up in the same Langfuse session.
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
service and the payment provider. The `CamelOpenAIConversationId` header carries the session id of the client, so that
the requests of one conversation end up in the same Langfuse session. The `description` of a route or a step is the
label [Kaoto](https://kaoto.io/) shows for it on the canvas, and `note` explains the step:

![The routes in Kaoto: the assistant, and the three tools it can call](./kaoto.png)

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
to store them; `detailed` gives the same structure without the content. `basic` stays cheap: in our measurements against
a mock LLM it adds about 10 µs per model call, next to about 110 µs for the tracing itself.

Pull the model, then run the routes with the [Camel CLI](/manual/camel-jbang.html), the OpenTelemetry SDK and its OTLP
exporter, pointed at Langfuse:

```shell
ollama pull qwen3:4b-instruct

export OTEL_SERVICE_NAME=support-assistant
export OTEL_EXPORTER_OTLP_PROTOCOL=http/protobuf
export OTEL_EXPORTER_OTLP_ENDPOINT=http://localhost:3000/api/public/otel
export OTEL_EXPORTER_OTLP_HEADERS="Authorization=Basic $(printf 'pk-lf-...:sk-lf-...' | base64 | tr -d '\n'),x-langfuse-ingestion-version=4"
export OTEL_METRICS_EXPORTER=none
export OTEL_LOGS_EXPORTER=none
export OTEL_JAVA_GLOBAL_AUTOCONFIGURE_ENABLED=true

camel run support.camel.yaml application.properties --profile=prod \
  --dep=camel:opentelemetry2,camel:ai-observability \
  --dep=io.opentelemetry:opentelemetry-sdk-extension-autoconfigure:1.68.0,io.opentelemetry:opentelemetry-exporter-otlp:1.68.0
```

With Langfuse Cloud, set the endpoint of your region, such as `https://cloud.langfuse.com/api/public/otel`. The `tr` keeps
the header on one line, as `base64` on Linux wraps long output.

`--profile=prod` matters: in its default `dev` profile, `camel run` keeps the traces in memory for the Camel TUI instead
of exporting them. That is useful too, as [shown below](#in-the-terminal-the-camel-tui).

To run the [exported Camel Main project](https://github.com/Croway/camel-agent-langfuse) instead, keep the same `OTEL_*`
variables and start it with Maven and Java:

```shell
git clone https://github.com/Croway/camel-agent-langfuse.git
cd camel-agent-langfuse
./mvnw clean package
java -jar target/camel-agent-langfuse-1.0.0-SNAPSHOT.jar
```

## Ask the agent

A customer asks about a late order:

```shell
curl -X POST http://localhost:8080/support -H 'X-Session-Id: alice-session-1' -H 'Content-Type: text/plain' \
  -d "Hi, I'm alice@example.com. My order still hasn't arrived and it was promised for last week. Can you check it and refund me if it is late?"
```

The agent answers:

```text
Your order 1001 has been refunded due to being late by 8 days. The refund ID is R-7731.
```

The trace in Langfuse shows the whole run: the HTTP request, the `openai` endpoint, and under the agent run four model
calls with the three tool calls between them. Each tool call has the Camel route that ran it underneath.

![The agent run in Langfuse: four model calls and the three tool calls between them](./agent-run.png)

Select a model call to see exactly what the model got. The third call received the customer and the order status as
tool results, was offered three tools, and asked for `refundOrder`:

![A model call at level full: the tools offered, the system prompt, and the earlier tool calls with their arguments and results](./model-call.png)

## The bug you only see in the trace

Same session, second question:

```shell
curl -X POST http://localhost:8080/support -H 'X-Session-Id: alice-session-1' -H 'Content-Type: text/plain' \
  -d "This is alice@example.com again. Do I have any other open orders?"
```

The agent answers:

```text
Your order 1001 is 8 days late and will be refunded. Refund initiated for order 1001 due to late delivery.
```

A confident answer. The trace tells another story: the agent looked up the customer and the order, and never called
`refundOrder`. A small model does not do the same thing on every run, so yours may differ, which is why you want the
trace.

![The second run: lookupCustomer and getOrderStatus, no refundOrder, and an answer that says a refund was initiated](./missing-refund.png)

This is the kind of failure that no metric shows and that customers notice first: an answer that claims an action no tool
performed. With the trace in hand, the fixes are concrete: a system prompt that only allows claiming what a tool result
confirms, a check on the `CamelOpenAIMcpToolCalls` header before the answer leaves the route, or a Langfuse evaluation that
flags such answers. The header lists the tools the model asked for: without `refundOrder` in it there was no refund, but
only the result of the tool tells that a requested refund succeeded.

The session view puts the two requests of the conversation together, with the messages and the tool calls of each:

![The Langfuse session: both requests of the conversation, with their messages and tool calls](./session.png)

## Not only Langfuse

Langfuse is one viewer among many. What is new in Camel 4.24 is the data, and it is standard OpenTelemetry, so it also
goes to the tracing backend you already run. Only the endpoint changes, here to a local Jaeger, and the Langfuse headers
go away:

```shell
export OTEL_EXPORTER_OTLP_ENDPOINT=http://localhost:4318
unset OTEL_EXPORTER_OTLP_HEADERS
```

| Viewer | What it shows |
|--------|---------------|
| Tracing backends, such as Jaeger, Grafana Tempo or VictoriaTraces | The same tree of agent run, model calls and tool calls. At level `full`, the messages, tool arguments and results are attributes of the spans. |
| Metrics, such as Prometheus with Grafana or Perses dashboards | The number of model calls, their duration and their tokens, per model. Good for trends and alerts, but a metric does not tell what the agent did in one run. |
| Camel TUI | The same tree and the messages, in the terminal, without a backend. |
| Langfuse | The same spans, with the messages laid out as a conversation, plus sessions, costs and evaluations. |

The [second post](/blog/2026/09/camel-genai-observability-spring-boot/) sets up Prometheus, VictoriaTraces and Perses for
Camel.

### In the terminal: the Camel TUI

While you develop, you do not need a backend to see an agent run. In the `dev` profile the spans stay in memory, and
the [Camel TUI](/manual/camel-jbang-tui.html) shows them. Stop the application, and start the same two files without the
exporter:

```shell
camel run support.camel.yaml application.properties
```

Send the two questions again, and open the TUI in another terminal:

```shell
camel tui support
```

Open the *OTel Spans* tab (press `0` for *More*, then `o` and Enter), press Enter on a trace, and select the agent run
(◆). The panel below the trace sums it up: the model calls (●) with their tokens, the tool calls (⚙), and where the time
went. In this run the second answer was "Your order 1001 is late by 8 days and has been refunded", and once more the steps
have no `refundOrder`:

![The OTel Spans tab of the Camel TUI: the agent run with three model calls, lookupCustomer and getOrderStatus, and no refundOrder](./tui-agent-run.png)

Press `t` to read the conversation from top to bottom: the question, each tool the model called, what the tool returned,
and the answer. The model goes from the result of `getOrderStatus` straight to "has been refunded", with no `refundOrder`
call in between. It does not see the first request either, so nothing it read says that the order was refunded: it made
that up. As in Langfuse, the messages are there because the level is `full`:

![The whole conversation of the second request in the Camel TUI: the question, the calls of lookupCustomer and getOrderStatus with their results, and the answer that claims a refund](./tui-conversation.png)

`camel get genai` prints the same runs as a table, with the tokens and the time of each call. The TUI and this command
read from the running application, so the runs are gone when it stops. To keep them, send the spans to a backend.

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
