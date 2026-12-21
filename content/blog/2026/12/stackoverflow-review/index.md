---
title: "What 1,700 unanswered Stack Overflow questions taught us about Camel"
date: 2026-12-21
draft: true
authors: [croway, davsclaus]
categories: ["Community", "AI"]
keywords: ["apache camel", "stack overflow", "documentation", "bugs", "ai", "triage"]
preview: "We went through the Camel questions on Stack Overflow that never got a good answer. Most were answerable, some were real bugs, and many showed docs gaps."
---

<!--
DRAFT for Federico (croway) to drive.
- Federico: please write the section "How it started" yourself: how you came up with the idea, how you collected and
  classified the questions, and the first round of fixes that came out of it before December. The notes in that section
  are placeholders from Claus's side, check and replace them.
- Federico: the post is too long. You are welcome to change or cut anything you like: drop sections, shorten the
  lists, reorder, rewrite. Nothing here is fixed.
- Writing with AI is fine, but you direct it: read the whole post, keep cutting until it is short and readable, and
  check every claim and code sample. See "Editorial bar" in README.md. Delete this comment before publishing.
- Numbers below are as of 21 Dec 2026; refresh the PR and JIRA counts before publishing.
-->

Stack Overflow holds years of questions about Apache Camel. Many of them never got a useful answer: some have no
answer at all, others have answers that nobody accepted or voted for. Together they are a list of the places where
Camel users got stuck, and we decided to work through it.

## How it started

<!-- Federico: replace this section with your own story. Placeholders: -->

TODO (Federico): how the idea came up, how the questions were collected and ranked (by views), how each question was
classified, and what the review page looked like.

TODO (Federico): the first round of work, before December. By 19 November it had led to 70 merged pull requests
(54 on `main`, 16 backports to the 4.22.x and 4.18.x LTS branches) and 49 resolved JIRAs, from a list of about 500
improvements: bugs, validations, error messages, options, docs and features.

## The unanswered questions

The set has 1,708 Camel questions: 777 with no answer, and 914 whose answers were never accepted or voted up.
Together they have about 1.4 million views. Most were asked between 2019 and 2023.

Each question was classified first, then checked against the code on Camel `main`:

| Verdict | Questions |
|---|---|
| Answerable today, from the docs or the code | 993 (58%) |
| Fixed in a later Camel release | 177 (10%) |
| Not enough information to tell | 171 (10%) |
| Obsolete: a removed component, or a Camel 2 API | 135 (8%) |
| Out of scope for this review | 126 (7%) |
| Still a problem on `main` | 106 (6%) |

More than half could be answered today. The answer exists, but users did not find it. And one in ten was fixed long ago,
while the question still shows up in search results without saying so.

## The most serious bugs

Ranked by what they do to your data:

- **Kafka pausable EIP can lose or duplicate records.** The poll that pauses the consumer drops its records, and when
  the consumer resumes it seeks to the beginning of the partitions by default, so it reads them all again; with
  `seekTo=END` the dropped records are lost instead
  ([CAMEL-28779](https://issues.apache.org/jira/browse/CAMEL-28779)).
- **A route stop moves good files to the error folder.** A file whose exchange is cut off by a stop or a shutdown
  timeout is moved to `moveFailed`, as if it had failed, and is not picked up again after the restart. This affects
  file, ftp and smb ([CAMEL-28794](https://issues.apache.org/jira/browse/CAMEL-28794)).
- **seda with `multipleConsumers=true` hides failures.** A copy that fails in a `@Consume` method, or in a route
  without an error handler, never reaches the exception handler
  ([CAMEL-28722](https://issues.apache.org/jira/browse/CAMEL-28722)).
- **Resequence orders by `hashCode`** when the sequence value cannot be compared, such as an xpath NodeList: no error,
  just the wrong order ([CAMEL-28760](https://issues.apache.org/jira/browse/CAMEL-28760)).
- **Memory on large inputs.** A streaming split of a zip or tar file keeps every entry in memory until the split ends
  ([CAMEL-28687](https://issues.apache.org/jira/browse/CAMEL-28687)). An IMAP `searchTerm` with a date relative to
  now cannot be sent to the server, so every poll downloads the whole folder
  ([CAMEL-28701](https://issues.apache.org/jira/browse/CAMEL-28701)). The queue of the netty consumer has no limit,
  so a slow UDP route fills the heap (a docs update with the options to avoid it is in review).
- **camel-jms with a username and password fails every connection** when the connection factory is a
  `CachingConnectionFactory` or `SingleConnectionFactory`
  ([CAMEL-28743](https://issues.apache.org/jira/browse/CAMEL-28743)).

Two are fixed already: `${originalBody}` of a stream gave an empty body on a second read
([CAMEL-28768](https://issues.apache.org/jira/browse/CAMEL-28768)), and camel-kafka ignored `partitionKey` for an
Iterable body ([CAMEL-28769](https://issues.apache.org/jira/browse/CAMEL-28769)).

Some of these were found by reading the code; each JIRA says how it was found, and each fix comes with a test.

## What surprised us

- **The timer that replays since 1970.** `timer:foo?time=08:00:00&pattern=HH:mm:ss` gets the date 1 January 1970, so
  the timer fires at once instead of at 8 o'clock. With `fixedRate=true` it then runs every missed period since 1970,
  as fast as it can ([CAMEL-28627](https://issues.apache.org/jira/browse/CAMEL-28627)). For a daily time, use cron.
- **A test that never ran.** A test class in camel-core had no `@Test` and its name did not end in `Test`. Turned into
  a real test, it failed: `interceptSendToEndpoint` does not intercept a send made from `onException`, although the
  docs say it does ([CAMEL-28649](https://issues.apache.org/jira/browse/CAMEL-28649)).
- **Our own scaffolding.** The component archetype generated a component whose path option was never set
  ([CAMEL-28696](https://issues.apache.org/jira/browse/CAMEL-28696)).
- **Rest DSL and browsers.** The response format is chosen by a substring match on the `Accept` header, so a browser
  gets XML or an error ([CAMEL-28674](https://issues.apache.org/jira/browse/CAMEL-28674)).
- **Bugs come in families.** Uploading several files under the same form field kept only the last file, in four
  places: camel-servlet, camel-jetty, camel-platform-http-vertx and the Spring Boot platform-http starter. A fix that
  lands in one component does not always reach its siblings.

The docs were often wrong rather than missing: a section that described how the code used to work, an option that had
stopped doing anything, an example that had drifted from the code. Most of the docs pull requests are corrections.

## Feature ideas worth doing

The questions also show what users keep building around Camel themselves:

- **Kafka `breakOnFirstError` without a reconnect storm.** Today a poison record makes the consumer close, rejoin the
  group and poll again in a tight loop. The idea is to seek the same consumer back to the failed record, with an
  optional delay ([CAMEL-28672](https://issues.apache.org/jira/browse/CAMEL-28672)).
- **JMS: acknowledge from the route.** An `acknowledgeAfterListener` option, so a `CLIENT_ACKNOWLEDGE` route can
  acknowledge the message itself, asked for since 2015
  ([CAMEL-28665](https://issues.apache.org/jira/browse/CAMEL-28665)).
- **Stop a route when its source is drained.** `maxIdleSeconds` on the duration route policy, per route; today idle
  detection exists only for the whole application
  ([CAMEL-28668](https://issues.apache.org/jira/browse/CAMEL-28668)).
- **Debezium restarts a failed engine** after a delay and resumes from its offsets
  ([CAMEL-28795](https://issues.apache.org/jira/browse/CAMEL-28795)).
- **Reload on a Spring Cloud refresh**, so `/actuator/refresh` reloads Camel too
  ([CAMEL-28793](https://issues.apache.org/jira/browse/CAMEL-28793)).
- **camel-http sends a Map body as a form**, as camel-vertx-http does for a MultiMap
  ([CAMEL-28735](https://issues.apache.org/jira/browse/CAMEL-28735)).
- **A removed component names its replacement.** `rabbitmq:` would say it was removed and to use spring-rabbitmq,
  instead of "not a built-in Camel component"
  ([CAMEL-28788](https://issues.apache.org/jira/browse/CAMEL-28788)).

And many of the tickets share one theme: error messages that say what to write, not only what went wrong.

## What came out of it

- 173 JIRAs: 59 bugs, 110 improvements and 4 new features, unassigned and ready for anyone to pick up.
- 38 documentation pull requests in Camel (29 merged so far), plus updates in Camel Spring Boot and Camel Quarkus.

<!-- TODO: refresh the counts, and link a JIRA filter for the open tickets. -->

## How we did it

The checking was done with AI coding agents, directed by us. Every verdict was checked against the code on `main`,
not against the old answers or the model's memory, and a docs change that could not be confirmed in the code was left
out. The agents filed the JIRAs and wrote the pull requests; we reviewed them, and made the calls the agents should not
make, such as saying no to a feature, or deciding whether a change in behaviour is worth an upgrade-guide entry.

## If you find an old answer

An answer from 2020 may describe a Camel that no longer exists: one in ten of these questions was already fixed.
Check the current documentation for your Camel version, and if something still looks wrong, ask on the
[user mailing list or Zulip](/community/support/), or open a JIRA.
