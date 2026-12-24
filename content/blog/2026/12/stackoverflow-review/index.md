---
title: "What 4,300 Stack Overflow questions taught us about Camel"
date: 2026-12-23
draft: true
authors: [croway, davsclaus]
categories: ["Community", "AI"]
keywords: ["apache camel", "stack overflow", "documentation", "bugs", "ai", "triage"]
preview: "In November we checked 4,300 Stack Overflow questions against the Camel code: what we learned, what we fixed, and what is open for you to pick up."
---

Stack Overflow has more than 11,000 questions about Apache Camel, and each one is a place where a user got stuck. In
November we checked 4,300 of them against the current Camel code, and used what we found to improve Camel.

## How it started

On 10 November I (Federico) asked an AI agent how many Camel questions on Stack Overflow have no answer. About 1,900. I
picked a recent one: one route called another, the called route failed, and the error handler (`onException`) of the
first route did not run. Camel worked as designed, but our docs did not explain it, so the question became a
[docs fix](https://github.com/apache/camel/pull/29562) the same day.

If one question can do that, what about all of them?

I downloaded the questions with the Stack Exchange API. I kept those asked since 2019, plus older ones with at least
5,000 views: 4,322 questions about Camel, answered or not. AI agents checked each question against the latest Camel code
and docs (the `main` branch). For 195 of their findings, they also wrote a test to prove the problem. The tests showed
that two of them were not real problems, and we caught a third false alarm while working on the fix.

## How we chose what to fix

The result was a list of 478 possible improvements. But a finding can be correct and still not be worth a change: the
code may work that way for a good reason, the problem may never happen in a real application, or the fix may break
existing routes. You need to know Camel to tell the difference. So the agents proposed, and Claus and I decided: what to
fix, what to only document, and what to leave as it is.

I started with the bugs with the most views, the regressions (things that used to work and broke in a newer release),
and the docs that were wrong. I chose the work batch by batch, and 70 pull requests were merged in three days, including
backports to older Camel releases. Then we ranked what was left by how serious it was and by views. Seriousness counted
more: a bug that fails silently, confirmed by a test, could reach the top of the list with 5,000 views, while a
misleading error message needed 40,000 to get there. Feature ideas came last.

Views are only a hint. A question with 575 views, about a file that was processed twice, led us to a different and worse
bug: since Camel 4.7, a file consumer set up to skip files it had already seen (`idempotent=true` with
`readLock=idempotent`) did not pick up any file at all
([CAMEL-26977](https://issues.apache.org/jira/browse/CAMEL-26977)).

In December, Claus went through the rest of the list. That gave 38 more pull requests for the docs and 173 JIRA
tickets, and a "no" to some ideas, such as a cluster service (for leader election) based on a JDBC database.

## What the questions say

Of the 4,322 questions, 1,708 were unresolved: almost all of them had no answer at all, or only answers that nobody
accepted or upvoted. When we checked these 1,708 in November:

- 58% could be answered from the docs or the code.
- 10% were about a problem already fixed in a later Camel release.
- 6% were still a problem in the latest code.

The rest were obsolete, out of scope, or did not have enough information. For more than half, the answer already
existed. That is why so many of our changes make the docs and the error messages clearer.

## Five fixes worth knowing

They are all in Camel 4.24, and the Kafka fix is also in 4.22.3. The views are those of the related questions: they show
the interest in the topic, not how many people hit the bug.

- **"No consumers available on endpoint" (100,000 views):** you get this error when you send a message to a route that
  is not there. The message now says if the route is missing or only stopped, and suggests a similar name if there is
  one: "did you mean direct://reportRoute?"
  ([CAMEL-27117](https://issues.apache.org/jira/browse/CAMEL-27117)).
- **An expression in `to()` (44,000 views):** `to("jms:queue:orders-${header.region}")` does not pick a queue per
  region: it sends every message to one queue whose name is literally `orders-${header.region}`. Camel now logs a
  warning at startup that says to use `toD` (dynamic to) instead
  ([CAMEL-27065](https://issues.apache.org/jira/browse/CAMEL-27065)).
- **A memory leak in `throwException` (28,000 views):** when an error handler (`onException` or `doCatch`) threw the
  same exception object for every failed message, Camel attached the original error of each message to it, so they
  piled up in memory
  ([CAMEL-26980](https://issues.apache.org/jira/browse/CAMEL-26980)).
- **An FTP error that looked like an empty directory (26,000 views):** when the server refused the data connection, for
  example in active mode, the route kept polling as if the directory was empty, and logged nothing. Now the poll fails
  and shows the reply of the server ([CAMEL-26984](https://issues.apache.org/jira/browse/CAMEL-26984)).
- **Kafka commits after an aggregator (10,000 views):** since 4.22, when a route committed its Kafka offsets by hand
  (an asynchronous manual commit), the commit failed if it ran on another thread than the Kafka consumer. That happens
  for example when an aggregator sends out a batch on a timeout. Now the commit is handed over to the consumer thread
  ([CAMEL-26978](https://issues.apache.org/jira/browse/CAMEL-26978)).

## Help us fix the rest

About 150 of the 173 December tickets are
[still open](https://issues.apache.org/jira/issues/?jql=project%20%3D%20CAMEL%20AND%20reporter%20%3D%20davsclaus%20AND%20key%20%3E%3D%20CAMEL-28620%20AND%20key%20%3C%3D%20CAMEL-28796%20AND%20resolution%20%3D%20Unresolved),
and most have no assignee. One example: `timer:daily?time=08:00:00&pattern=HH:mm:ss&fixedRate=true` does not wait for 8
o'clock. The pattern has no date, so Camel reads the time as 8 o'clock on 1 January 1970. The timer then tries to catch
up on every run it missed since then: one for every second since 1970, as fast as it can
([CAMEL-28627](https://issues.apache.org/jira/browse/CAMEL-28627)).

Five contributors fixed more than 20 of the tickets in the first three days. Thank you
[ammachado](https://github.com/ammachado), [Ayush0612005](https://github.com/Ayush0612005),
[planby-hyeonjunpark](https://github.com/planby-hyeonjunpark), [bambambam](https://github.com/bambambam) and
[saravanakumar1987](https://github.com/saravanakumar1987)!

And if you land on an old answer, check the docs of your Camel version first. If something still looks wrong, ask on the
[mailing list or Zulip](/community/support/), or open a JIRA.
