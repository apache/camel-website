# Camel in production: error handling, testing, observability and deployment

Part of the Apache Camel documentation for AI tools; the index is https://camel.apache.org/llms.txt.

## Error Handling

Camel provides multiple levels of error handling. Understanding when to use each is critical for building resilient integrations.

- **[Error Handler](https://camel.apache.org/manual/error-handler.md)** — the default mechanism. Configured per route or globally on the CamelContext. The `DefaultErrorHandler` retries locally; the `DeadLetterChannel` sends failed messages to a designated endpoint after retries are exhausted.
- **[Dead Letter Channel](https://camel.apache.org/components/next/eips/dead-letter-channel.md)** — an error handler that moves failed exchanges to a dead letter endpoint (e.g., a Kafka topic, a database, a file) for later inspection or reprocessing. Configure with `deadLetterChannel("kafka:errors.dlq")`.
- **[onException](https://camel.apache.org/manual/exception-clause.md)** — exception-specific handling. Match on exception type and define per-exception behavior: retry count, delay, whether the exchange is handled or continued. Redelivery options go inside `redeliveryPolicy`.
- **[Circuit Breaker](https://camel.apache.org/components/next/eips/circuitBreaker-eip.md)** — wraps a call to an external service. Opens after repeated failures, preventing cascading outages. Backed by Resilience4j or MicroProfile Fault Tolerance.
- **[Retry](https://camel.apache.org/manual/error-handler.md)** — configured via redelivery policies on the error handler or `onException`. Supports max attempts, delay, back-off multiplier, and retry-while predicates.

## Testing

- **[Testing Overview](https://camel.apache.org/manual/testing.md)** — how to test Camel routes: unit tests, integration tests, and the camel-test framework.
- **[CamelTestSupport](https://camel.apache.org/manual/testing.md)** — base class for JUnit 6 tests, in `camel-test-junit6` (`org.apache.camel.test.junit6`). Provides a `CamelContext`, `ProducerTemplate`, and `MockEndpoint` setup out of the box. On Spring Boot, use `@CamelSpringBootTest` from `camel-test-spring-junit6` instead: see Java DSL in a Spring Boot application in [Writing Camel routes](https://camel.apache.org/llms/routes.md).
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
