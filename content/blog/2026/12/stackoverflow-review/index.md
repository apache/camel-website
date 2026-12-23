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
November we checked 4,300 of them against the Camel code, and used the result to improve Camel.

## How it started

On 10 November I asked an AI agent how many Camel questions on Stack Overflow have no answer. About 1,900. I picked a
recent one: a called route failed, and the `onException` of the calling route did not run. Camel worked as designed, but
our docs did not explain it, so the question became a [docs fix](https://github.com/apache/camel/pull/29562) the same
day.

If one question can do that, what about all of them?

I downloaded the questions with the Stack Exchange API, and kept mostly those asked since 2019 and the older ones with
at least 5,000 views: 4,322 about Camel, answered or not. AI agents checked each question against the code and the docs
on `main`, and tested 195 of their findings. The tests ruled out two, and we caught a third false alarm while working on
the fix.

## How we chose what to fix

The result was a list of 478 possible improvements. But a finding can be correct and still not be worth a change: the
code may work that way for a good reason, the problem may never happen in a real application, or the fix may break
existing routes. You need to know Camel to tell the difference. So the agents proposed, and Claus and I decided: what to
fix, what to only document, and what to leave as it is.

I started with the bugs with the most views, the regressions, and the docs that were wrong. I chose the work batch by
batch, and 70 pull requests, backports included, were merged in three days. Then we ranked what was left by severity and
views: a silent bug confirmed by a test went to the top with 5,000 views, a misleading error message with 40,000.
Feature ideas came last.

Views are only a hint. A question with 575 views, about a file that was processed twice, led us to a different and worse
bug: since 4.7, a file consumer with `idempotent=true` and `readLock=idempotent` never consumed a file
([CAMEL-26977](https://issues.apache.org/jira/browse/CAMEL-26977)).

In December, Claus went through the rest of the list: 38 more pull requests for the docs, 173 JIRA tickets, and a "no" to
some ideas, such as a cluster service based on JDBC.

## What the questions say

1,708 of the questions were unresolved: almost all of them have no accepted or upvoted answer. In November:

- 58% could be answered from the docs or the code.
- 10% were fixed in a later Camel release.
- 6% were still a problem.

The rest were obsolete, out of scope, or did not have enough information. For more than half, the answer already
existed. That is why so many of our changes make the docs and the error messages clearer.

## Five fixes worth knowing

They are all in Camel 4.24, and the Kafka fix is also in 4.22.3. The views are those of the related questions: they show
the interest in the topic, not how many people hit the bug.

- **"No consumers available on endpoint" (100,000 views):** the message now says if the route is missing or stopped, and
  suggests a similar name if there is one: "did you mean direct://reportRoute?"
  ([CAMEL-27117](https://issues.apache.org/jira/browse/CAMEL-27117)).
- **An expression in `to()` (44,000 views):** `to("jms:queue:orders-${header.region}")` sends every message to one queue
  with exactly that name. Camel now logs a warning at startup that says to use `toD`
  ([CAMEL-27065](https://issues.apache.org/jira/browse/CAMEL-27065)).
- **A memory leak in `throwException` (28,000 views):** when `onException` or `doCatch` threw one shared exception
  instance, Camel attached the original exception of every message to it, and kept them all in memory
  ([CAMEL-26980](https://issues.apache.org/jira/browse/CAMEL-26980)).
- **An FTP error that looked like an empty directory (26,000 views):** when the server refused the data connection, for
  example in active mode, the route polled forever, without files and without a log. Now the poll fails with the reply
  of the server ([CAMEL-26984](https://issues.apache.org/jira/browse/CAMEL-26984)).
- **Kafka commits after an aggregator (10,000 views):** since 4.22, an asynchronous manual commit failed when it came
  from another thread, such as the timeout thread of an aggregator. Now the consumer thread makes the commit
  ([CAMEL-26978](https://issues.apache.org/jira/browse/CAMEL-26978)).

## Call to action

About 150 of the December tickets are
[still open](https://issues.apache.org/jira/issues/?jql=project%20%3D%20CAMEL%20AND%20reporter%20%3D%20davsclaus%20AND%20key%20%3E%3D%20CAMEL-28620%20AND%20key%20%3C%3D%20CAMEL-28796%20AND%20resolution%20%3D%20Unresolved),
and most have no assignee. One example: `timer:daily?time=08:00:00&pattern=HH:mm:ss&fixedRate=true` does not wait for 8
o'clock. In UTC, it fires once for every second since 1 January 1970, as fast as it can
([CAMEL-28627](https://issues.apache.org/jira/browse/CAMEL-28627)).

Five contributors fixed more than 20 of the tickets in the first three days. Thank you
[ammachado](https://github.com/ammachado), [Ayush0612005](https://github.com/Ayush0612005),
[planby-hyeonjunpark](https://github.com/planby-hyeonjunpark), [bambambam](https://github.com/bambambam) and
[saravanakumar1987](https://github.com/saravanakumar1987)!

And if you land on an old answer, check the docs of your Camel version first. If something still looks wrong, ask on the
[mailing list or Zulip](/community/support/), or open a JIRA.
