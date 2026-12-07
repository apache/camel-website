---
title: "Camel Quarkus 4.0.0 Released"
date: 2026-12-09
authors: ["jamesnetherton"]
categories: ["Releases"]
keywords: ["apache camel", "camel quarkus", "release", "quarkus", "quarkus 4", "4.0.0"]
preview: "The next major version of Camel Quarkus is here"
summary: "Camel Quarkus 4.0.0 release"
---

We're happy to announce the release of **Camel Quarkus 4.0.0**!

Back when we [released Camel Quarkus 3.40.0](/blog/2026/09/camel-quarkus-release-3.40.0/), we promised that Quarkus 4 support was coming soon. Here it is. Camel Quarkus 4.0.0 aligns with **Camel 4.24.0** and **Quarkus 4.0**. Thanks to everyone who contributed to this release!

For the full list of changes, see the [release notes](https://github.com/apache/camel-quarkus/releases/tag/4.0.0).

## Camel 4.24.0

Camel 4.24 is a big release. It has chaos testing, deterministic simulation tests, more than 1200 bug fixes and plenty more. For details, read the [Camel 4.24 what's new blog post](/blog/2026/12/camel424-whatsnew/).

## Quarkus 4.0

Quarkus 4 is the foundation for this release, and it brings a lot of change. Java 21 is now the minimum, it moves to Vert.x 5, Netty 4.2, Jackson 3 and Hibernate ORM 8. The [Quarkus 4.0 release announcement](https://quarkus.io/blog/quarkus-4-0-released/) covers all of the finer details.

## Migration guide

A new major version means some breaking changes. Before you upgrade, please read the [Camel Quarkus 4.0.0 migration guide](/camel-quarkus/next/migration-guide/4.0.0.html). The main changes are:

* **Java 21 is the minimum** (following Quarkus 4), and **Java 25** is supported. JDK 17 support has been dropped.
* **Jackson 3**. The `camel-quarkus-jackson`, `jacksonxml`, `jackson-avro` and `jackson-protobuf` extensions now use the Jackson 3 data formats of Camel. The extension and data format names are unchanged, but any custom `ObjectMapper`, module, serializer or deserializer must use the Jackson 3 `tools.jackson` packages.
* **Xalan is gone**. The XSLT extension now uses the XSLT implementation built into the JDK. External DTDs, entities, `xsl:import` and `xsl:include` are now denied unless a `URIResolver` resolves them.
* **`camel-quarkus-junit5` is gone**. Use `camel-quarkus-junit` instead.
* **Some duplicated configuration properties were removed**. These are `quarkus.camel.trace.*`, `quarkus.camel.type-converter.statistics-enabled`, `quarkus.camel.source-location-enabled` and `quarkus.camel.routes-discovery.enabled`. Use the standard Camel options instead.
* **Some extensions were removed** because their components were removed from Camel: `csimple`, `digitalocean`, `headersmap`, `iec60870`, `irc`, `json-patch`, `langchain4j-tools`, `leveldb`, `ognl` and `splunk`. The [Camel 4.23 upgrade guide](/manual/camel-4x-upgrade-guide-4_23.html) suggests replacements where there are any. For example, `langchain4j-tools` users can move to `ai-tool`, and `splunk` users can move to `splunk-hec`.

## Known issues

A few things don't work yet on Quarkus 4. We're working on them, and you can follow the progress in the issues mentioned below.

* **camel-quarkus-keycloak** works in JVM mode only. Native mode will be supported again in a future release ([#9528](https://github.com/apache/camel-quarkus/issues/9528)).
* **camel-quarkus-arangodb** does not work, because the ArangoDB Java driver is not yet compatible with Vert.x 5 ([#9358](https://github.com/apache/camel-quarkus/issues/9358)).

## New features

### New extensions

* **[Chaos](/camel-quarkus/next/reference/extensions/chaos.html)** supports the new Camel chaos module. It turns on faults in a running application during development and reports how your routes cope.
* **[OData](/camel-quarkus/next/reference/extensions/odata.html)** for the new `camel-odata` component.
* **[XSD JSON](/camel-quarkus/next/reference/extensions/xsd-json.html)** converts XML to JSON and back, using an XML Schema (or the types in a WSDL) to get the types, arrays, order and namespaces right.
* **[AI Resource](/camel-quarkus/next/reference/extensions/ai-resource.html)** lets a Camel route act as a read-only AI resource.

### New Dev UI pages

The Camel section of the Quarkus Dev UI has some new pages to help you see what your routes are doing in dev mode:

* **Trace** lets you turn tracing on and off and lists recent exchanges. You can step through each processor of an exchange and see the body, headers, variables, properties, any exception and the elapsed time. There's a pause button for when messages are flying by too fast.
* **Message History** shows the steps of the latest completed exchange.
* **Errors** collects the failures from your routes and groups them by route, node and exception type. For each one it shows how many times it happened, whether it was handled, the message history and the stack trace.
* **Expression Evaluator** lets you try out an expression or predicate in any language your application has, against a sample message with a body, headers and variables of your choosing. If you pick Simple, a side panel lists its functions so you can search for them and insert them as you type. No more restarting the app to check a Simple expression!
* **Chaos** comes with the new chaos extension. It lets you view and change the chaos rules and see how your routes coped.

### Annotation based testing with `@CamelQuarkusTest`

If you have ever wanted `CamelQuarkusTestSupport` features without extending a base class, this one is for you. `@CamelQuarkusTest` lets you set up Camel test features with annotation attributes. It implies `@QuarkusTest`, so you don't need both.

```java
@CamelQuarkusTest(routes = GreetingTest.Routes.class)
class GreetingTest {

    @Inject
    ProducerTemplate template;

    @EndpointInject("mock:result")
    MockEndpoint result;

    @Test
    void greets() throws Exception {
        result.expectedBodiesReceived("Hello World");
        template.sendBody("direct:start", "World");
        result.assertIsSatisfied();
    }

    public static class Routes extends RouteBuilder {
        @Override
        public void configure() {
            from("direct:start").transform().simple("Hello ${body}").to("mock:result");
        }
    }
}
```

It can also advise application routes, replace route consumers with `replaceRouteFromWith`, and swap registry beans with `@ReplaceInRegistry`. Tests can share the application with other test classes, or run in an isolated mode for features that must act before routes are created. `@CamelQuarkusTest` works in JVM mode only. See the [testing guide](/camel-quarkus/next/user-guide/testing/camel-quarkus-test.html) for all the options.

### Route diagrams from your tests

Camel 4.21 added the ability to render routes as diagrams, and you can now generate them as part of your tests. Add `camel-quarkus-diagram`, set `dumpRouteDiagramFolder`, and PNG diagrams of your routes, including a route topology diagram, are written when the tests run:

```java
@CamelQuarkusTest(dumpRouteDiagramFolder = "src/docs/diagrams")
class RouteDiagramTest {
    @Test
    void dumpRouteDiagrams() {
    }
}
```

Your route documentation now stays up to date with the code. `CamelQuarkusTestSupport` supports this too.

### AI extension improvements

* The Camel Quarkus AI extensions now support **Quarkus LangChain4j 2**.
* **LangChain4j Ingest** now uses the `camel-langchain4j-ingest` component and the LangChain4j ingestion Kamelets. It has new options for parsers (Tika and Docling for binary formats), embedding batch size, document splitters, maximum document size and filtering.
* Routes using `ai-resource` are served as **MCP resources**.
* `ai-tool` routes publish their `outputSchema` and return `structuredContent`.
* The MCP protocol version `2026-07-28` (stateless clients) is now tested and documented.

## New examples

The [Camel Quarkus examples](https://github.com/apache/camel-quarkus-examples) have some new additions:

* **`a2a`** shows the Agent2Agent protocol.
* **`http-pqc-j25`** shows post-quantum TLS with the Quarkus TLS registry on Java 25, without Bouncy Castle.
* **`secure-partner-gateway`** shows a partner gateway with OIDC, role-based access control and a tamper-evident audit trail.

### Help for your AI coding assistant

If you use an AI assistant with the Quarkus Agent MCP, Camel Quarkus now ships built-in **skills**. They give the assistant Camel Quarkus guidance before it starts writing code. In dev mode, two Dev MCP tools, `camelCatalogDoc` and `camelValidateEndpointUri`, give the assistant component documentation and endpoint URI validation from your application's own Camel catalog. You don't need to install another MCP server. See the new [Quarkus Agent MCP](/camel-quarkus/next/user-guide/quarkus-agent-mcp.html) page in the user guide for details.

## Feedback welcome

That's it for Camel Quarkus 4.0.0! Upgrade, try it out and let us know how it goes. Bug reports, feature ideas and general comments are all welcome. Feel free to reach out to us on [Zulip](https://camel.zulipchat.com/#narrow/stream/257302-camel-quarkus) or open a [GitHub issue](https://github.com/apache/camel-quarkus/issues/new/choose).

## What's next?

Camel Quarkus 4.0.0 is the first step on the Quarkus 4 journey. Over the next few releases, we'll keep polishing and stabilizing things as we head towards the first Quarkus 4 LTS release.

Happy coding!
