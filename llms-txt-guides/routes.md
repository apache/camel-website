# Writing Camel routes

Part of the Apache Camel documentation for AI tools; the index is https://camel.apache.org/llms.txt. Read it before writing or changing a route: the concepts, canonical YAML examples, the YAML DSL rules and the mistakes models make most often.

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

## Java DSL in a Spring Boot application

Spring Boot is the most used Camel runtime. Its routes are usually Java: a `RouteBuilder` that is a Spring bean. The EIPs, components and options are the same as in YAML. This is a complete application: a REST endpoint that takes an order as JSON, validates it with a Spring service, and sends large orders to review.

```
pom.xml
src/main/java/com/example/orders/Application.java
src/main/java/com/example/orders/Order.java
src/main/java/com/example/orders/OrderService.java
src/main/java/com/example/orders/OrderRoutes.java
src/main/resources/application.properties
src/test/java/com/example/orders/OrderRoutesTest.java
```

`pom.xml`: the parent is `spring-boot-starter-parent` at the Spring Boot version of the Camel release (`springBoot` in `https://camel.apache.org/download/versions.json`), and `camel-spring-boot-bom` is imported as shown in [Dependencies and project setup](https://camel.apache.org/llms/dependencies.md). The dependencies, with no versions:

```xml
<dependencies>
  <dependency>
    <groupId>org.apache.camel.springboot</groupId>
    <artifactId>camel-spring-boot-starter</artifactId>
  </dependency>
  <dependency>
    <groupId>org.apache.camel.springboot</groupId>
    <artifactId>camel-platform-http-starter</artifactId>
  </dependency>
  <dependency>
    <groupId>org.apache.camel.springboot</groupId>
    <artifactId>camel-jackson-starter</artifactId>
  </dependency>
  <dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-web</artifactId>
  </dependency>

  <dependency>
    <groupId>org.apache.camel</groupId>
    <artifactId>camel-test-spring-junit6</artifactId>
    <scope>test</scope>
  </dependency>
  <dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-test</artifactId>
    <scope>test</scope>
  </dependency>
</dependencies>
```

`Application.java` is a plain Spring Boot application:

```java
package com.example.orders;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class Application {

    public static void main(String[] args) {
        SpringApplication.run(Application.class, args);
    }
}
```

`Order.java` and `OrderService.java`: the JSON body becomes a record, and Simple reads its fields as `${body.amount}`:

```java
package com.example.orders;

public record Order(String id, String customer, double amount) {
}
```

```java
package com.example.orders;

import org.springframework.stereotype.Service;

@Service
public class OrderService {

    public Order validate(Order order) {
        if (order.amount() <= 0) {
            throw new IllegalArgumentException("amount must be positive, was " + order.amount());
        }
        return order;
    }
}
```

`OrderRoutes.java`:

```java
package com.example.orders;

import org.apache.camel.Exchange;
import org.apache.camel.LoggingLevel;
import org.apache.camel.builder.RouteBuilder;
import org.apache.camel.model.rest.RestBindingMode;
import org.springframework.stereotype.Component;

// Spring Boot starts every RouteBuilder that is a Spring bean
@Component
public class OrderRoutes extends RouteBuilder {

    private final OrderService orderService;

    public OrderRoutes(OrderService orderService) {
        this.orderService = orderService;
    }

    @Override
    public void configure() {
        // applies to every route in this RouteBuilder; declare it before the routes
        onException(IllegalArgumentException.class)
            .handled(true)
            .setHeader(Exchange.HTTP_RESPONSE_CODE, constant(400))
            .setBody(simple("Invalid order: ${exception.message}"));

        // the REST DSL runs on the Spring Boot web server through camel-platform-http-starter.
        // inlineRoutes(false) keeps direct:new-order a route of its own, so a test can call it;
        // by default a direct route that only one REST service calls is inlined into that service
        restConfiguration().bindingMode(RestBindingMode.json).inlineRoutes(false);

        rest("/orders")
            .post().type(Order.class).to("direct:new-order");

        from("direct:new-order").routeId("new-order")
            .bean(orderService, "validate")
            .choice()
                // {{...}} is a property placeholder, resolved from application.properties
                .when(simple("${body.amount} > {{orders.review-threshold}}"))
                    .to("direct:review")
                .otherwise()
                    .log("Order ${body.id} accepted")
            .end()
            .setBody(simple("Order ${body.id} received"));

        from("direct:review").routeId("review")
            .log(LoggingLevel.WARN, "Order ${body.id} of ${body.amount} needs review");
    }
}
```

`application.properties`:

```properties
# Camel options are camel.main.*, camel.component.<name>.* and so on; see the Spring Boot page of the docs
camel.main.name = orders

# read by the route as {{orders.review-threshold}}
orders.review-threshold = 1000
```

`OrderRoutesTest.java`, with JUnit 6 and `camel-test-spring-junit6`:

```java
package com.example.orders;

import org.apache.camel.EndpointInject;
import org.apache.camel.ProducerTemplate;
import org.apache.camel.component.mock.MockEndpoint;
import org.apache.camel.test.spring.junit6.CamelSpringBootTest;
import org.apache.camel.test.spring.junit6.MockEndpointsAndSkip;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import static org.junit.jupiter.api.Assertions.assertEquals;

@CamelSpringBootTest
@SpringBootTest
// replaces direct:review with mock:direct:review, so the test can assert on it
@MockEndpointsAndSkip("direct:review")
class OrderRoutesTest {

    @Autowired
    ProducerTemplate template;

    @EndpointInject("mock:direct:review")
    MockEndpoint review;

    // the tests share one Spring context, and so one CamelContext and its mock endpoints
    @BeforeEach
    void resetMocks() {
        review.reset();
    }

    @Test
    void largeOrderGoesToReview() throws Exception {
        review.expectedMessageCount(1);

        String reply = template.requestBody("direct:new-order", new Order("A1", "acme", 5000), String.class);

        assertEquals("Order A1 received", reply);
        review.assertIsSatisfied();
    }

    @Test
    void invalidOrderIsRejected() throws Exception {
        review.expectedMessageCount(0);

        String reply = template.requestBody("direct:new-order", new Order("A2", "acme", -1), String.class);

        assertEquals("Invalid order: amount must be positive, was -1.0", reply);
        review.assertIsSatisfied();
    }
}
```

Run it with `mvn spring-boot:run`, then `curl -X POST localhost:8080/orders -H 'Content-Type: application/json' -d '{"id":"A1","customer":"acme","amount":5000}'`. Things to get right:

- A `RouteBuilder` runs only when it is a Spring bean (`@Component`). Inject Spring beans through its constructor and call them with `.bean(orderService, "validate")`.
- `{{name}}` is a property placeholder, read from `application.properties`. `${...}` in a route is the Simple language, not a Spring property.
- Camel options go in `application.properties`: `camel.main.*` for Camel itself and `camel.component.<name>.<option>` for a component, e.g. `camel.component.kafka.brokers`.
- Without `spring-boot-starter-web` nothing keeps the application running: set `camel.main.run-controller = true`.
- A `direct:` route that only one REST service calls is inlined into that service, and nothing else can call it, a test included. `restConfiguration().inlineRoutes(false)` keeps it a route of its own.
- The tests of a class share one Spring context, so reset the mock endpoints before each test.
- Use the JUnit 6 test modules, `camel-test-spring-junit6` here and `camel-test-junit6` without Spring Boot (packages `org.apache.camel.test.spring.junit6` and `org.apache.camel.test.junit6`). The JUnit 5 modules still exist, pinned to JUnit 5.
- YAML routes work in Spring Boot too: add `camel-yaml-dsl-starter`, and the files in `src/main/resources/camel/` are loaded with no configuration, next to the Java routes.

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

Always validate generated YAML routes against the YAML DSL JSON Schema of the user's Camel version. The [Camel MCP Server](https://camel.apache.org/manual/camel-jbang-mcp.md) provides validation, component option lookup, and endpoint URI checking — use it to catch errors before running.

camel.apache.org has the schemas of each release, with the version in the file name: `https://camel.apache.org/schema/yaml-dsl/camelYamlDsl-<version>.json` for every release since 4.18.0, and `camelYamlDsl-canonical-<version>.json` since 4.21.0. The schemas of `next` change with every commit, so they are on GitHub. The current ones:

<!-- yaml-schemas -->

There are two variants, described under Schema Variants in [YAML DSL](https://camel.apache.org/components/next/others/yaml-dsl.md):

- **Canonical** (`camelYamlDsl-canonical.json`): only the explicit form of each step, such as `log: {message: "${body}"}`, and no `oneOf` or `anyOf`. Generate and validate routes with this one: it is the canonical form described in Structure rules above. Camel 4.18 does not have it.
- **Classic** (`camelYamlDsl.json`): also accepts the shorthands, such as `log: "${body}"`, which the runtime still loads. Use it to check routes a person wrote by hand.

Name route files `*.camel.yaml`: editors with YAML schema support (VS Code with the Red Hat YAML extension, IntelliJ IDEA) then validate them with no setup, because [SchemaStore](https://www.schemastore.org) maps that name to the classic schema of the main branch. Do not add a `# yaml-language-server: $schema=...` line to route files; it is only needed to make an editor use the canonical schema or the schema of one release.

## Areas to understand in depth

For high-quality answers about routing, code generation, and troubleshooting, AI models should understand these areas in depth:

- **Enterprise Integration Patterns (EIPs)** — the 65+ patterns and their Camel implementations, not just names but trade-offs and when to use each. See [EIPs](https://camel.apache.org/components/next/eips/enterprise-integration-patterns.md).
- **Endpoint URIs and Components** — syntax, parameters, and how to discover them via the catalog (<!-- stat:components --> connectors). See [Components](https://camel.apache.org/components/next/index.md).
- **DSLs** — YAML (declarative structure, nesting rules) and Java DSL differences; YAML is preferred for new examples and AI-assisted development.
- **Message Model** — Exchange, headers vs. properties vs. variables, type conversion, data formats. See Core Concepts at the top of this guide.
- **Expression Languages** — especially the [Simple language](https://camel.apache.org/components/next/languages/simple-language.md), the most commonly used expression language in Camel routes.
- **Resilience and Error Handling** — redelivery policies, dead letter channels, circuit breakers, compensation. See [Error Handling](https://camel.apache.org/manual/error-handler.md).
- **Modern Tooling** — Camel CLI (`dev`, `validate`, `trace`, `send`, `status`, `export`, `kubernetes`, TUI), hot-reload workflow. See [Camel CLI and TUI](https://camel.apache.org/llms/cli.md).
- **Runtimes** — embedding in Spring Boot vs. Quarkus (native compilation, dev mode, starters). See Runtimes in [llms.txt](https://camel.apache.org/llms.txt).
- **Testing and Observability** — mock endpoints, tracing, OpenTelemetry integration. See [Testing](https://camel.apache.org/manual/testing.md).
- **AI Features** — MCP/A2A protocols, LLM components, exposing routes as AI agent tools. See [AI integration](https://camel.apache.org/llms/ai.md).
- **Best Practices** — route granularity, separation of concerns, idempotency, avoiding over-engineering.
