---
title: "Keep temporary media URLs out of Camel review rows"
date: 2026-12-03
authors:
  - Mr-ZhangBo
draft: false
---

A media lookup can return a temporary preview URL and provider diagnostic fields alongside the values a review queue needs. Keeping the whole response couples the queue to fields that can expire or change. A small Apache Camel route can create a review row with just the internal ID and media kind.

I maintain EasyDown, a paid lookup API for supported public posts. Its [API documentation](https://easydown.org/docs/en/api) is one example of an upstream contract a producer could map into this route's input. The example uses a synthetic, already normalized payload. The fixture fields belong to the route's own schema.

## Make the output shape explicit

The route parses the JSON body, validates the two values, and constructs a `ReviewRow`. That allowlist keeps the preview URL and any future provider fields out of the row. `removeHeaders("*")` clears the existing message headers before the route serializes the row. Keep any header a downstream endpoint genuinely needs on a separate allowlist.

Save the project file as `pom.xml` and the Java class as `src/main/java/MediaProjection.java`.

```xml
<project xmlns="http://maven.apache.org/POM/4.0.0">
  <modelVersion>4.0.0</modelVersion>
  <groupId>example.camel</groupId>
  <artifactId>media-projection</artifactId>
  <version>1.0.0</version>
  <properties>
    <maven.compiler.release>17</maven.compiler.release>
    <project.build.sourceEncoding>UTF-8</project.build.sourceEncoding>
    <camel.version>4.18.6</camel.version>
  </properties>
  <dependencies>
    <dependency>
      <groupId>org.apache.camel</groupId>
      <artifactId>camel-core-engine</artifactId>
      <version>${camel.version}</version>
    </dependency>
    <dependency>
      <groupId>org.apache.camel</groupId>
      <artifactId>camel-core-languages</artifactId>
      <version>${camel.version}</version>
    </dependency>
    <dependency>
      <groupId>org.apache.camel</groupId>
      <artifactId>camel-direct</artifactId>
      <version>${camel.version}</version>
    </dependency>
    <dependency>
      <groupId>org.apache.camel</groupId>
      <artifactId>camel-jackson</artifactId>
      <version>${camel.version}</version>
    </dependency>
  </dependencies>
  <build>
    <plugins>
      <plugin>
        <groupId>org.apache.maven.plugins</groupId>
        <artifactId>maven-compiler-plugin</artifactId>
        <version>3.13.0</version>
      </plugin>
      <plugin>
        <groupId>org.codehaus.mojo</groupId>
        <artifactId>exec-maven-plugin</artifactId>
        <version>3.5.0</version>
        <configuration>
          <mainClass>MediaProjection</mainClass>
        </configuration>
      </plugin>
    </plugins>
  </build>
</project>
```

```java
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.Map;
import java.util.Set;
import org.apache.camel.Exchange;
import org.apache.camel.ProducerTemplate;
import org.apache.camel.builder.RouteBuilder;
import org.apache.camel.impl.DefaultCamelContext;
import org.apache.camel.model.dataformat.JsonLibrary;

public class MediaProjection {
    private static final Set<String> MEDIA_KINDS = Set.of("image", "video", "audio");

    public record ReviewRow(String id, String kind) {}

    public static void main(String[] args) throws Exception {
        try (var camel = new DefaultCamelContext()) {
            camel.addRoutes(new RouteBuilder() {
                @Override
                public void configure() {
                    from("direct:review")
                        .unmarshal().json(JsonLibrary.Jackson, Map.class)
                        .process(MediaProjection::project)
                        .removeHeaders("*")
                        .marshal().json(JsonLibrary.Jackson);
                }
            });
            camel.start();
            try (var producer = camel.createProducerTemplate()) {
                verify(producer);
            }
        }
    }

    private static void project(Exchange exchange) {
        var message = exchange.getMessage();
        Map<?, ?> input = message.getBody(Map.class);
        if (input == null || !(input.get("id") instanceof String id) || id.isBlank()) {
            throw new IllegalArgumentException("Expected a nonempty media ID");
        }
        if (!(input.get("kind") instanceof String kind) || !MEDIA_KINDS.contains(kind)) {
            throw new IllegalArgumentException("Unsupported media kind");
        }
        message.setBody(new ReviewRow(id, kind));
    }

    private static Exchange submit(ProducerTemplate producer, String json) {
        return producer.request("direct:review", exchange -> {
            exchange.getMessage().setBody(json);
            exchange.getMessage().setHeader("X-Api-Key", "LOCAL_TEST_MARKER");
        });
    }

    private static void verify(ProducerTemplate producer) throws Exception {
        var input = """
            {"id":"post_17","kind":"video","preview_url":"https://media.example.invalid/clip",
             "upstream_debug":{"request_id":"fixture-42"}}
            """;
        var exchange = submit(producer, input);
        if (exchange.isFailed()) {
            throw new IllegalStateException("Valid fixture should pass", exchange.getException());
        }

        var json = new ObjectMapper();
        var actual = json.readTree(exchange.getMessage().getBody(String.class));
        var expected = json.readTree("{\"id\":\"post_17\",\"kind\":\"video\"}");
        if (!actual.equals(expected) || exchange.getMessage().getHeader("X-Api-Key") != null) {
            throw new IllegalStateException("Unexpected body or header after projection");
        }

        for (var invalid : new String[] {
            "{\"kind\":\"video\"}", "{\"id\":\"post_17\",\"kind\":\"unknown\"}", "[invalid"
        }) {
            if (!submit(producer, invalid).isFailed()) {
                throw new IllegalStateException("Invalid fixture passed");
            }
        }

        System.out.println("Projection and header removal passed");
        System.out.println("Three invalid inputs rejected");
    }
}
```

## Run the fixtures

With JDK 17 or later and Maven, run this from the demo directory.

```sh
mvn -q compile exec:java
```

The valid fixture produces `{"id":"post_17","kind":"video"}`. The check compares the parsed JSON structurally and confirms that the test header is gone. Three other inputs fail the route. They cover a missing ID, an unsupported kind, and malformed JSON.

```text
Projection and header removal passed
Three invalid inputs rejected
```

Put the projection before the queue or database write. Feed only validated rows to that sink. For failures, log a small reason code and an internal correlation ID. That keeps the original upstream payload out of the error path as well.

*This example was run locally with Apache Camel 4.18.6 and synthetic data. AI assisted with drafting.*
