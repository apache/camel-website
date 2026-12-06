---
title: "One route configuration to park refusals and retry failures"
date: 2026-12-06
draft: false
authors: [maggwilly]
categories: ["Community", "Usecases"]
keywords: ["apache camel", "yaml dsl", "error handling", "route configuration", "onException", "redelivery", "idempotency", "kafka"]
preview: "A YAML DSL pattern that retries a business transaction as a whole and parks it with the original message when retrying cannot help."
---

A Kafka event says a deal was won in the CRM. The integration has to find or create the customer in
the ERP, create the invoice, then write the invoice number back on the deal. That is three HTTP calls
to two systems, and each call can go wrong in two ways that ask for opposite reactions.

The ERP may refuse the request: a missing field, an unknown currency. Sending the same request again
gets the same answer. Or the ERP may be unavailable or rate limiting us, and the same request will
succeed a minute later.

We wanted the route to treat the two cases differently and to keep that decision in a single file. This post shows the pattern we ended up with in the YAML DSL. It uses [route configurations](/manual/route-configuration.html),
`noErrorHandler` and the `useOriginalMessage` option of the
[exception clause](/manual/exception-clause.html).

## Status codes become exception types

Every HTTP call goes through a single `direct:http-call` route. That route looks at the status code
and translates it into one of two exceptions:

- a rate limit or a server error becomes an `IllegalStateException`;
- any other refusal becomes an `IllegalArgumentException`.

A network problem already arrives as an `IOException`. From here on, the rest of the integration
reasons about exception types and never looks at a status code again.

## The steps handle nothing

The three steps of a deal live in routes of their own. Each one points to a route configuration that
turns error handling off:

```yaml
- routeConfiguration:
    id: failures-go-to-the-caller
    errorHandler:
      noErrorHandler: {}
```

```yaml
- route:
    id: create-erp-invoice
    routeConfigurationId: failures-go-to-the-caller
    from:
      uri: direct:create-erp-invoice
      steps:
        # build the request, call direct:http-call, keep the invoice number
```

With no error handler of their own, the steps let the exception travel up to the route that consumes
the [Kafka](/components/next/kafka-component.html) topic. A deal is therefore retried as a whole, from its first step.

## The consuming route decides what happens

The consuming route points to the second route configuration, the only place where a decision is
taken:

```yaml
- routeConfiguration:
    id: deal-failures
    onException:
      - onException:
          id: on-refused
          exception:
            - java.lang.IllegalArgumentException
          handled:
            constant:
              expression: "true"
          useOriginalMessage: true
          steps:
            - to:
                uri: direct:park-deal
      - onException:
          id: on-failed
          exception:
            - java.lang.IllegalStateException
            - java.io.IOException
          redeliveryPolicy:
            maximumRedeliveries: "{{deal.max-redeliveries}}"
            redeliveryDelay: "{{deal.redelivery-delay}}"
            useExponentialBackOff: true
            backOffMultiplier: "2"
            maximumRedeliveryDelay: "{{deal.max-redelivery-delay}}"
            retryAttemptedLogLevel: WARN
          handled:
            constant:
              expression: "true"
          useOriginalMessage: true
          steps:
            - to:
                uri: direct:park-deal
```

A refusal goes to `direct:park-deal` at once. A failure is retried with a delay that doubles, up to a
ceiling, and is parked only when the attempts run out. In both cases `useOriginalMessage` matters:
by the time the invoice call fails, the body holds an ERP request and the event is no longer in it. The parked record is
the event as it was received, with the reason, so that someone can replay it once the cause is fixed.

## Retrying the whole deal has a price

If the invoice was created and the third call failed, the retry runs the first two steps again. Each
step has to be safe to run twice:

- the customer step looks the customer up by CRM account before creating it, so the second run finds
  the customer created by the first;
- the invoice step sends the deal id as the `Idempotency-Key` header, which the ERP uses to return
  the invoice it already created.

The second point depends on the target system. An API with no idempotency key needs a lookup before
the creation, as for the customer.

## What we would keep from this

- Translate status codes into exception types once, close to the HTTP call.
- Give the inner routes `noErrorHandler`, so that one route owns the retry.
- Keep the two `onException` blocks side by side in a route configuration: the reviewer reads the
  whole failure policy in one file.
- Read every delay and limit from a property. The values differ between a test ERP and production.

The complete integration is published as a template,
[Won CRM Deal to ERP Invoice](https://docs.camelx.io/projects/templates/deal-won-to-erp/), with its
files, its properties and the cases it covers. How such templates also serve as a starting point for
AI agents is the subject of
[Apache Camel templates as a harness for AI agents](https://blog.camelx.io/integration-templates-ai-agents/).
