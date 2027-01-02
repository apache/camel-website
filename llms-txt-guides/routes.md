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

### CSV rows to JSON, one file per row (split)

```yaml
- route:
    from:
      uri: file:inbox?includeExt=csv
      steps:
        - unmarshal:
            csv:
              useMaps: true
        - split:
            expression:
              simple:
                expression: "${body}"
            steps:
              - marshal:
                  json: {}
              - to:
                  uri: file:outbox?fileName=${file:onlyname.noext}-${exchangeProperty.CamelSplitIndex}.json
```

With `orders.csv` of two rows in `inbox`, this writes `orders-0.json` and `orders-1.json`. Without `fileName`, each row is written to a file with the name of the CSV file, so only the last row is left, and there is no error. Use the row number in the name, not a column such as `id`, as the next CSV file may not have that column. Camel moves the CSV file to `inbox/.camel` when it is done; `noop=true` leaves it in `inbox`.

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

### REST API from an OpenAPI contract (contract first)

The API is defined by its OpenAPI contract, `api.yaml`:

```yaml
openapi: 3.0.3
info:
  title: Hello API
  version: 1.0.0
paths:
  /api/hello:
    get:
      operationId: hello
      responses:
        "200":
          description: A greeting
          content:
            text/plain:
              schema:
                type: string
  /api/hello/{name}:
    get:
      operationId: helloName
      parameters:
        - name: name
          in: path
          required: true
          schema:
            type: string
      responses:
        "200":
          description: A greeting for name
          content:
            text/plain:
              schema:
                type: string
```

and `hello.camel.yaml` implements each operation as the route `direct:<operationId>`:

```yaml
# The REST API is the OpenAPI contract in api.yaml: each operation calls the route direct:<operationId>
- rest:
    openApi:
      specification: api.yaml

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
      uri: direct:helloName
      steps:
        - setBody:
            expression:
              simple:
                expression: "Hello ${header.name}!"
```

Run both with `camel run hello.camel.yaml api.yaml`, then `curl localhost:8080/api/hello/Claus` answers `Hello Claus!`. Camel serves only the paths in the contract. An operation without a route fails the startup (`missingOperation`, default `fail`), except in developer mode, which includes `camel run`: there it answers 204 until you write its route. `camel run --open-api=api.yaml` serves the contract alone, before any route exists. The REST DSL can also define an API in code (`rest:` with `get:`, `post:`), but start from the contract when there is one.

## One integration, three ways

The route on the home page, Kafka to a database, made into a complete integration three ways: with the Camel CLI in YAML, on Spring Boot in Java, and on Quarkus in Java. It reads orders as JSON from the Kafka topic `orders`, validates each, stores it in the `orders` table, and sends an invalid order unchanged to the topic `orders-invalid`. Each version runs and is tested without a Kafka broker by stubbing Kafka. An in-memory H2 database stands in for yours. All three were built, tested and run with Camel 4.24.0 (Spring Boot 4.2.0, Quarkus platform 4.0.2).

### Camel CLI and YAML

Two files, and no project: `orders.camel.yaml`

```yaml
# An order that fails validation goes unchanged to the orders-invalid topic, and the route goes
# on with the next message. Error handlers are top-level list items, before the routes.
- onException:
    exception:
      - org.apache.camel.support.processor.PredicateValidationException
    handled:
      constant:
        expression: "true"
    useOriginalMessage: true
    steps:
      - log:
          loggingLevel: WARN
          message: "Invalid order sent to orders-invalid: ${exception.message}"
      - to:
          uri: kafka:orders-invalid

- route:
    id: orders
    from:
      uri: kafka:orders
      parameters:
        # a stable consumer group: the route resumes where it left off and instances share the records
        groupId: orders
      steps:
        - unmarshal:
            json:
              library: Jackson
        - validate:
            expression:
              simple:
                expression: "${body[amount]} > 0"
        - to:
            uri: "sql:INSERT INTO orders (id, amount) VALUES (:#id, :#amount)"
        - log:
            message: "Order ${body[id]} stored"
```

and `application.properties`:

```properties
camel.main.name = orders

# the Kafka broker; with camel run --stub=kafka no broker is needed
camel.component.kafka.brokers = localhost:9092

# the database: an in-memory H2 database stands in for yours here
camel.jbang.dependencies = com.h2database:h2:2.4.240
camel.beans.ordersDb = #class:org.h2.jdbcx.JdbcDataSource
camel.beans.ordersDb.url = jdbc:h2:mem:orders;DB_CLOSE_DELAY=-1;INIT=CREATE TABLE IF NOT EXISTS orders (id VARCHAR(20) PRIMARY KEY, amount DECIMAL(10,2))
```

Run it with Kafka stubbed, so no broker is needed, and send it orders:

```
camel run orders.camel.yaml application.properties --stub=kafka
camel cmd send --endpoint=kafka:orders --body='{"id":"A1","amount":250}' orders
camel cmd send --endpoint=kafka:orders --body='{"id":"A3","amount":-1}' orders
camel cmd stub orders --browse
```

The log shows `Order A1 stored`, and `camel cmd stub --browse` shows A3 on `orders-invalid`. Without `--stub` the route uses the broker in `camel.component.kafka.brokers`; `camel infra run kafka` starts one in a container. When the prototype works, `camel export` turns it into a Spring Boot or Quarkus project.

### Spring Boot and Java

`pom.xml`: the parent is `spring-boot-starter-parent` at the Spring Boot version of the Camel release (`springBoot` in `https://camel.apache.org/download/versions.json`), and `camel-spring-boot-bom` is imported as shown in [Dependencies and project setup](https://camel.apache.org/llms/dependencies.md). The dependencies, with no versions:

```xml
<dependencies>
  <dependency>
    <groupId>org.apache.camel.springboot</groupId>
    <artifactId>camel-spring-boot-starter</artifactId>
  </dependency>
  <dependency>
    <groupId>org.apache.camel.springboot</groupId>
    <artifactId>camel-kafka-starter</artifactId>
  </dependency>
  <dependency>
    <groupId>org.apache.camel.springboot</groupId>
    <artifactId>camel-jackson-starter</artifactId>
  </dependency>
  <dependency>
    <groupId>org.apache.camel.springboot</groupId>
    <artifactId>camel-sql-starter</artifactId>
  </dependency>
  <!-- the DataSource the sql component uses; H2 stands in for your database driver -->
  <dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-jdbc</artifactId>
  </dependency>
  <dependency>
    <groupId>com.h2database</groupId>
    <artifactId>h2</artifactId>
    <scope>runtime</scope>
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

`Order.java`, the record the JSON becomes (Simple reads its fields as `${body.amount}`), and `OrderService.java`:

```java
package com.example.orders;

public record Order(String id, double amount) {
}
```

```java
package com.example.orders;

import org.springframework.stereotype.Service;

@Service
public class OrderService {

    public void validate(Order order) {
        if (order.amount() <= 0) {
            throw new IllegalArgumentException("amount must be positive, was " + order.amount());
        }
    }
}
```

`OrderRoutes.java`:

```java
package com.example.orders;

import org.apache.camel.LoggingLevel;
import org.apache.camel.builder.RouteBuilder;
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
        // An order that fails validation goes unchanged to the orders-invalid topic, and the route
        // goes on with the next message. It applies to every route of this RouteBuilder.
        onException(IllegalArgumentException.class)
            .handled(true)
            .useOriginalMessage()
            .log(LoggingLevel.WARN, "Invalid order sent to orders-invalid: ${exception.message}")
            .to("kafka:orders-invalid");

        from("kafka:orders?groupId=orders").routeId("orders")
            .unmarshal().json(Order.class)
            .bean(orderService, "validate")
            .to("sql:INSERT INTO orders (id, amount) VALUES (:#${body.id}, :#${body.amount})")
            .log("Order ${body.id} stored");
    }
}
```

`application.properties` and `schema.sql`, both in `src/main/resources`:

```properties
camel.main.name = orders
# nothing else keeps a Spring Boot application without a web server running
camel.main.run-controller = true

# Camel component options are camel.component.<name>.<option>
camel.component.kafka.brokers = localhost:9092

# the DataSource the sql component uses; an in-memory H2 database stands in for yours here,
# and Spring Boot creates its table from schema.sql
spring.datasource.url = jdbc:h2:mem:orders
```

```sql
CREATE TABLE IF NOT EXISTS orders (id VARCHAR(20) PRIMARY KEY, amount DECIMAL(10,2));
```

`OrderRoutesTest.java`, with JUnit 6 and `camel-test-spring-junit6`. `@StubEndpoints` turns the Kafka endpoints into in-memory stubs, so the test sends to the real route with no broker:

```java
package com.example.orders;

import java.util.concurrent.TimeUnit;

import org.apache.camel.CamelContext;
import org.apache.camel.EndpointInject;
import org.apache.camel.ProducerTemplate;
import org.apache.camel.builder.NotifyBuilder;
import org.apache.camel.component.mock.MockEndpoint;
import org.apache.camel.test.spring.junit6.CamelSpringBootTest;
import org.apache.camel.test.spring.junit6.MockEndpoints;
import org.apache.camel.test.spring.junit6.StubEndpoints;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

@CamelSpringBootTest
@SpringBootTest
// the kafka endpoints become in-memory stubs, so the test needs no Kafka broker
@StubEndpoints("kafka*")
// and a mock records what is sent to orders-invalid
@MockEndpoints("kafka:orders-invalid")
class OrderRoutesTest {

    @Autowired
    CamelContext context;

    @Autowired
    ProducerTemplate template;

    @Autowired
    JdbcTemplate jdbc;

    @EndpointInject("mock:kafka:orders-invalid")
    MockEndpoint invalid;

    @Test
    void validOrderIsStored() {
        NotifyBuilder done = new NotifyBuilder(context).whenDone(1).create();

        template.sendBody("kafka:orders", "{\"id\":\"A1\",\"amount\":250}");

        assertTrue(done.matches(10, TimeUnit.SECONDS));
        assertEquals(250.0, jdbc.queryForObject("SELECT amount FROM orders WHERE id = 'A1'", Double.class));
    }

    @Test
    void invalidOrderGoesToOrdersInvalid() throws Exception {
        String order = "{\"id\":\"A3\",\"amount\":-1}";
        invalid.expectedBodiesReceived(order);

        template.sendBody("kafka:orders", order);

        invalid.assertIsSatisfied();
        assertEquals(0, jdbc.queryForObject("SELECT COUNT(*) FROM orders WHERE id = 'A3'", Integer.class));
    }
}
```

Build it with `mvn package`, which runs the test, and run it with `java -jar target/orders-1.0.0-SNAPSHOT.jar` (the artifact of this `pom.xml`); it needs the broker in `camel.component.kafka.brokers`.

### Quarkus and Java

Create the project with `quarkus create app` or code.quarkus.io, which writes the `pom.xml` with the Quarkus platform BOMs and the Quarkus Maven plugin (see Quarkus in [Dependencies and project setup](https://camel.apache.org/llms/dependencies.md)), or add the extensions with `quarkus ext add`. The dependencies, with no versions:

```xml
<dependencies>
  <dependency>
    <groupId>org.apache.camel.quarkus</groupId>
    <artifactId>camel-quarkus-bean</artifactId>
  </dependency>
  <dependency>
    <groupId>org.apache.camel.quarkus</groupId>
    <artifactId>camel-quarkus-kafka</artifactId>
  </dependency>
  <dependency>
    <groupId>org.apache.camel.quarkus</groupId>
    <artifactId>camel-quarkus-jackson</artifactId>
  </dependency>
  <dependency>
    <groupId>org.apache.camel.quarkus</groupId>
    <artifactId>camel-quarkus-sql</artifactId>
  </dependency>
  <!-- the DataSource the sql component uses; H2 stands in for your database -->
  <dependency>
    <groupId>io.quarkus</groupId>
    <artifactId>quarkus-jdbc-h2</artifactId>
  </dependency>

  <dependency>
    <groupId>io.quarkus</groupId>
    <artifactId>quarkus-junit</artifactId>
    <scope>test</scope>
  </dependency>
  <dependency>
    <groupId>org.apache.camel.quarkus</groupId>
    <artifactId>camel-quarkus-junit</artifactId>
    <scope>test</scope>
  </dependency>
</dependencies>
```

`Order.java` is the same record as on Spring Boot. `OrderService.java` and `OrderRoutes.java` are CDI beans:

```java
package com.example.orders;

import jakarta.enterprise.context.ApplicationScoped;

@ApplicationScoped
public class OrderService {

    public void validate(Order order) {
        if (order.amount() <= 0) {
            throw new IllegalArgumentException("amount must be positive, was " + order.amount());
        }
    }
}
```

```java
package com.example.orders;

import jakarta.enterprise.context.ApplicationScoped;

import org.apache.camel.LoggingLevel;
import org.apache.camel.builder.RouteBuilder;

// Camel Quarkus finds every RouteBuilder; making it a CDI bean lets it have beans injected
@ApplicationScoped
public class OrderRoutes extends RouteBuilder {

    private final OrderService orderService;

    public OrderRoutes(OrderService orderService) {
        this.orderService = orderService;
    }

    @Override
    public void configure() {
        // An order that fails validation goes unchanged to the orders-invalid topic, and the route
        // goes on with the next message. It applies to every route of this RouteBuilder.
        onException(IllegalArgumentException.class)
            .handled(true)
            .useOriginalMessage()
            .log(LoggingLevel.WARN, "Invalid order sent to orders-invalid: ${exception.message}")
            .to("kafka:orders-invalid");

        from("kafka:orders?groupId=orders").routeId("orders")
            .unmarshal().json(Order.class)
            .bean(orderService, "validate")
            .to("sql:INSERT INTO orders (id, amount) VALUES (:#${body.id}, :#${body.amount})")
            .log("Order ${body.id} stored");
    }
}
```

`application.properties`:

```properties
camel.context.name = orders

# Camel component options are camel.component.<name>.<option>
camel.component.kafka.brokers = localhost:9092

# the DataSource the sql component uses; an in-memory H2 database stands in for yours here,
# and creates its table when it opens
quarkus.datasource.db-kind = h2
quarkus.datasource.jdbc.url = jdbc:h2:mem:orders;DB_CLOSE_DELAY=-1;INIT=CREATE TABLE IF NOT EXISTS orders (id VARCHAR(20) PRIMARY KEY, amount DECIMAL(10,2))

# the tests replace Kafka (see OrderRoutesTest); create a Kafka producer only when one sends
%test.camel.component.kafka.lazy-start-producer = true
```

`OrderRoutesTest.java`, with `CamelQuarkusTestSupport` from `camel-quarkus-junit`. The Quarkus application starts its routes before a test runs, so the test stubs Kafka with `AdviceWith`: the route reads from `direct:orders`, and a mock takes the place of `orders-invalid`:

```java
package com.example.orders;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;

import javax.sql.DataSource;

import io.quarkus.test.junit.QuarkusTest;
import jakarta.inject.Inject;
import org.apache.camel.builder.AdviceWith;
import org.apache.camel.component.mock.MockEndpoint;
import org.apache.camel.quarkus.test.CamelQuarkusTestSupport;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;

@QuarkusTest
class OrderRoutesTest extends CamelQuarkusTestSupport {

    @Inject
    DataSource dataSource;

    // the test uses the application's routes and adds none of its own
    @Override
    public boolean isUseRouteBuilder() {
        return false;
    }

    // There is no Kafka broker in the test: the route reads from direct:orders instead, and a mock
    // takes the place of the orders-invalid topic
    @BeforeEach
    void stubKafka() throws Exception {
        AdviceWith.adviceWith(context, "orders", route -> {
            route.replaceFromWith("direct:orders");
            route.mockEndpointsAndSkip("kafka:orders-invalid");
        });
    }

    @Test
    void validOrderIsStored() throws Exception {
        template.sendBody("direct:orders", "{\"id\":\"A1\",\"amount\":250}");

        assertEquals(250.0, amountOf("A1"));
    }

    @Test
    void invalidOrderGoesToOrdersInvalid() throws Exception {
        String order = "{\"id\":\"A3\",\"amount\":-1}";
        MockEndpoint invalid = getMockEndpoint("mock:kafka:orders-invalid");
        invalid.expectedBodiesReceived(order);

        template.sendBody("direct:orders", order);

        invalid.assertIsSatisfied();
        assertEquals(null, amountOf("A3"));
    }

    private Double amountOf(String id) throws Exception {
        try (Connection connection = dataSource.getConnection();
             PreparedStatement query = connection.prepareStatement("SELECT amount FROM orders WHERE id = ?")) {
            query.setString(1, id);
            try (ResultSet result = query.executeQuery()) {
                return result.next() ? result.getDouble(1) : null;
            }
        }
    }
}
```

Build it with `mvn package`, which runs the test, and run it with `java -jar target/quarkus-app/quarkus-run.jar`; it needs the broker in `camel.component.kafka.brokers`.

### Things to get right

These came up while building the three versions:

- Give a Kafka consumer a `groupId`. Without one, Camel uses a new consumer group at each start: the route does not resume from where it stopped, and every instance of the application receives every record.
- `useOriginalMessage()` sends the record as it arrived, not the body the route had made of it when it failed.
- The `validate` EIP throws `org.apache.camel.support.processor.PredicateValidationException`; `onException` needs that exact class name.
- In `sql:`, `:#id` reads a key of a `Map` body (the YAML version unmarshals to a `Map`); with a typed body, use an expression: `:#${body.id}`.
- `{{name}}` is a property placeholder; `${...}` in a route is the Simple language, not a Spring or Quarkus property. Component options go in `application.properties` as `camel.component.<name>.<option>`, e.g. `camel.component.kafka.brokers`.
- On Spring Boot, a `RouteBuilder` runs only when it is a Spring bean (`@Component`), and an application without a web server needs `camel.main.run-controller = true` to keep running. On Quarkus, every `RouteBuilder` is found; make it a CDI bean to have beans injected.
- On Quarkus, `.bean(...)` needs the `camel-quarkus-bean` extension. The tests pass without it, because `camel-quarkus-junit` brings it onto the test classpath, and the application then fails at startup.
- Stub Kafka in tests: `@StubEndpoints("kafka*")` on Spring Boot, `--stub=kafka` with the Camel CLI, and `AdviceWith` with `CamelQuarkusTestSupport` on Quarkus, where `%test.camel.component.kafka.lazy-start-producer = true` keeps the replaced Kafka producers from connecting to a broker.
- Use the JUnit 6 test modules: `camel-test-spring-junit6` on Spring Boot, `camel-test-junit6` without a runtime (packages `org.apache.camel.test.spring.junit6` and `org.apache.camel.test.junit6`). The JUnit 5 modules still exist, pinned to JUnit 5. Quarkus uses JUnit 6 through `quarkus-junit` and `camel-quarkus-junit`.
- YAML routes work on Spring Boot too: add `camel-yaml-dsl-starter`, and the files in `src/main/resources/camel/` are loaded with no configuration, next to the Java routes.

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
- `replace` has the expression last, and in braces: `${replace('.csv','',${header.name})}`, not `${replace(header.name,'.csv','')}`. The null-safe operator has a dot: `${header.name?.trim()}`, not `${header.name?trim()}`. Up to Camel 4.24 both mistakes give an empty text without an error.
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
