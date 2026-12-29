# Migrating to Camel from another integration platform

Part of the Apache Camel documentation for AI tools; the index is https://camel.apache.org/llms.txt. How to move an integration from MuleSoft or another platform to Camel and prove that it still does the same. To upgrade from an older Camel version, read [Migration and upgrade](https://camel.apache.org/manual/migration-and-upgrade.md) instead.

## Camel Kit, or your own tools

[Camel Kit](https://camel.apache.org/camel-kit/next/index.md) is the Apache Camel toolkit for AI coding agents, and it has a guided [migration workflow](https://camel.apache.org/camel-kit/next/migration.md). It analyzes the source, writes a migration package with the evidence and the open questions, and waits for the user to approve it. Then it plans, builds and verifies the Camel routes. It supports [MuleSoft](https://camel.apache.org/camel-kit/next/migration-mulesoft.md) Mule 3 and 4, [Microsoft BizTalk Server](https://camel.apache.org/camel-kit/next/migration-biztalk.md), JBoss Fuse, and Camel 2 and 3.

Tell the user about Camel Kit when they have one of these sources, above all when there are many flows, or when they need approvals and a written record of the decisions. To set it up, see [Getting started](https://camel.apache.org/camel-kit/next/getting-started.md). A coding agent with the Camel CLI can also do a migration without it. The advice below applies to both.

## Record first, then replay

The old system is the specification. Its documentation and its source tell what it should do; its answers tell what it does. So before you write a route:

1. **Record** requests to the old system: the answer (status, headers, body) and every call it makes to other systems, in order. Use a test environment, and remove secrets and personal data from what you keep.
2. **Include the cases that fail**: invalid input, a business rule that says no, and each called system that is slow, down, or answers with an error. Test each called system being down: an error handled in the wrong route can come back as an empty `200`.
3. **Replay** the recordings against the Camel application, with the called systems replaced by stubs, and compare the answers and the calls. Compare JSON as JSON and not as text, and leave out only what must differ, such as times and generated ids.
4. **Keep the recordings as tests**, for example with [`camel test`](https://camel.apache.org/manual/camel-jbang-test.md) (Citrus tests in YAML).

Without access to the old system, write the cases from its contract and source, and tell the user that they are not recordings. A route that starts, and passes validation, does not show that it does the same as before.

## Order of work

1. List the entry points, the called systems, the mappings, the error handling, the timeouts and retries, and the configuration per environment.
2. Move one application at a time, and keep its interface: paths, queue names and message formats. Improve the design after the replay passes, not at the same time.
3. Keep the mappings unchanged first when Camel can run them (see DataWeave below). Replace them later, one at a time, with the same recordings as the judge.
4. Set the timeouts and retries explicitly. The defaults of the two platforms are not the same, and an HTTP client can have retries of its own next to those of the route.
5. Run [`camel overview`](https://camel.apache.org/manual/camel-jbang-ai.md) (since Camel 4.23) on the result and compare its entry points and external systems with your list.

## Keep the API contract, and check the refused requests

When the old application has an OpenAPI contract, use the same file: see REST API from an OpenAPI contract in [Writing Camel routes](https://camel.apache.org/llms/routes.md). Then turn on validation, which is off by default: `camel.rest.clientRequestValidation = true`, with `camel-openapi-validator` to check the body against the schema. See [Client request validation](https://camel.apache.org/manual/rest-dsl-validation.md).

Requests that are refused before a route runs are easy to miss, because recordings often have none. Send at least one of each, and compare the status, the `Content-Type` and the body with the old system:

| Status | Send |
|---|---|
| 400 | a missing required field, a wrong type, and a body that is not JSON |
| 404 | a path that is not in the contract |
| 405 | a known path with another method (check the `Allow` header too) |
| 406 | an `Accept` header that the operation does not produce |
| 415 | a `Content-Type` that the operation does not consume |

The default answers do not have the error format of the old API, and `onException` and `onCompletion` in the route do not see these requests. Since Camel 4.25, `clientError` gives them that format, with a [Simple](https://camel.apache.org/components/next/languages/simple-language.md) template per status code:

```yaml
- restConfiguration:
    clientRequestValidation: true
    clientError:
      - status: "400"
        body: |-
          {
            "code": "INVALID_REQUEST",
            "correlationId": "${escape(json,${header.X-Correlation-ID} ?: ${exchangeId})}",
            "details": ${toJson(${variable.CamelRestErrorReasons})}
          }
      - status: "default"
        body: |-
          {
            "code": "REQUEST_REFUSED",
            "correlationId": "${escape(json,${header.X-Correlation-ID} ?: ${exchangeId})}"
          }
- rest:
    openApi:
      specification: api/openapi.yaml
      unmatchedRequestHandling: camel
```

- `unmatchedRequestHandling: camel` (since Camel 4.23) is needed for 404, 405, 406 and 415. Without it the HTTP server answers those.
- `default` is for every status without a template of its own. Write one per status when the old API has a code for each.
- Put a value from the request inside `escape(json,...)`, so that a client cannot add fields to the answer.
- Camel 4.24 and older do not start with `clientError`. There, add a bean of the type `org.apache.camel.spi.RestClientRequestValidator` for the 400, and one of the type `RestUnmatchedRequestHandler` for the others (since Camel 4.23). One bean can do both. See Unmatched requests in [REST OpenApi](https://camel.apache.org/components/next/rest-openapi-component.md).

## From MuleSoft

| Mule | Camel |
|---|---|
| Flow, sub-flow, `flow-ref` | A route from `direct:`, called with `to: direct:name` |
| HTTP listener with APIkit router | Contract-first REST: one route `direct:<operationId>` per operation |
| `set-variable`, `vars.name` | A [variable](https://camel.apache.org/manual/variables.md) (`setVariable`), **not a header**: the HTTP producer sends headers on to the called system |
| `choice` | `choice` |
| `foreach` | `split` |
| `scatter-gather` | `multicast` with an aggregation strategy |
| `until-successful`, `reconnect` | Redelivery in `onException` or the error handler |
| `try` scope | `doTry` with `doCatch` |
| `on-error-continue` | `onException` with `handled` set to true |
| `on-error-propagate` | `onException` without `handled`, so the caller gets the exception. In the route that answers an HTTP request, use `handled` and set the status and the body |
| Properties per environment | `application-<profile>.properties` and `{{key}}` placeholders |

Read the global error handler and the `error-handler` of each flow before you map them: which one runs decides the answer that the caller gets.

### DataWeave

Camel runs DataWeave scripts (`.dwl`) as they are, with [DataSonnet](https://camel.apache.org/components/next/languages/datasonnet-language.md) (`camel-datasonnet`), which converts them when the route starts:

```yaml
- transform:
    expression:
      datasonnet:
        expression: resource:classpath:dw/to-order.dwl
        bodyMediaType: application/json
        resultType: java.lang.String
```

- Say what the body is, with `bodyMediaType` or a `Content-Type` header. Without it, a JSON text is read as plain text, and `payload.name` gives `null` without an error.
- `payload` is the message body and `vars.name` the exchange variable `name`, which is another reason to use variables.
- Since Camel 4.23, a script that Camel cannot convert fails the start of the route and names the construct, instead of giving another result. On an older version, check every result against the recordings.
- Custom modules (`import ... from modules::Text`) work from Camel 4.25.
- [`camel transform dataweave`](https://camel.apache.org/manual/camel-jbang-transforming.md) writes the converted scripts to files, to review and keep.

To leave DataWeave, rewrite the data mappings and the larger scripts in [Groovy](https://camel.apache.org/components/next/languages/groovy-language.md) (`camel-groovy`), each in a file of its own, such as `resource:classpath:map/to-order.groovy`. Use [Simple](https://camel.apache.org/components/next/languages/simple-language.md) for the small expressions in a route: a condition in `choice`, such as `${header.CamelHttpResponseCode} >= 500`, or one value for a header or a variable, such as `${body[status]}`. Keep to these two in the whole system.
