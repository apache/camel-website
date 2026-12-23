---
title: "What 4,300 Stack Overflow questions taught us about Camel"
date: 2026-12-23
draft: true
authors: [croway, davsclaus]
categories: ["Community", "AI"]
keywords: ["apache camel", "stack overflow", "documentation", "bugs", "ai", "triage"]
preview: "We checked 4,300 Stack Overflow questions against today's Camel code: what we learned, the bugs we fixed, and what is open for you to pick up."
---

Stack Overflow has more than 11,000 questions about Apache Camel, and each one is a place where a user got stuck. We
checked 4,300 of them against today's code, and used the result to improve Camel.

## How it started

In November I asked an AI agent a simple question: how many Camel questions on Stack Overflow have no answer? About
1,900. I picked a recent one, about error handling across two routes. Camel worked as designed, but our docs did not
explain it, so the question became a [docs fix](https://github.com/apache/camel/pull/29562) the same day.

If one question can do that, what about all of them?

I downloaded the questions with the Stack Exchange API, and kept those asked since 2019 and the older ones with at least
5,000 views: 4,322 about Camel, answered or not. AI agents read each question and checked it against the code and the
docs on `main`. For 195 of their findings they also had to write a test that proves it. Two were wrong, and a third
turned out to be wrong when we tried to fix it.

## How we chose what to fix

The result was a list of 478 possible improvements: a list, not a plan. We ranked it by how bad the problem is and by
how many people see it, adding up the views of the questions behind each finding. First came the bugs with the most
views, the regressions, and the docs that were wrong. For the rest, a bug that silently does the wrong thing went to the
top with 5,000 views, a misleading error message with 40,000. New features came last.

Views are only a hint. One of the worst bugs, a file consumer that never consumed a file
([CAMEL-26977](https://issues.apache.org/jira/browse/CAMEL-26977)), came from a question with fewer than 600 views. And
a finding can be correct and still not be worth a change: the code may work that way for a good reason, the problem may
never happen in a real application, or the fix may break existing routes. You need to know Camel to tell the difference,
so Claus and I made those decisions: what to fix, what to only document, and what to leave as it is.

I chose the first fixes, batch by batch, and 70 pull requests, backports included, were merged in three days. In
December, Claus went through the rest of the list: 38 more pull requests for the docs, 173 JIRA tickets, and a "no" to
some ideas, such as a cluster service based on JDBC. The agents did much of the reading and writing, but we chose the
work, and a Camel committer merged each of these pull requests.

## What the questions say

1,708 of the questions have no accepted or upvoted answer. When we checked them:

- 58% could be answered from the current docs or code.
- 10% were fixed in a later Camel release.
- 6% were still a problem.

The rest were obsolete, out of scope, or did not have enough information. So most of these users did not need a new
feature: they needed a docs page they could find, or an error message that says what to do.

## Five fixes worth knowing

These are in Camel 4.24, with the views of the questions behind each one. The Kafka fix is also in 4.22.3.

- **"No consumers available on endpoint" (100,000 views):** the message now says if the route is missing or stopped, and
  suggests a similar name: "did you mean direct://reportRoute?"
  ([CAMEL-27117](https://issues.apache.org/jira/browse/CAMEL-27117)).
- **An expression in `to()` (44,000 views):** `to("jms:queue:orders-${header.region}")` sends every message to one queue
  with exactly that name. Camel now logs a warning at startup that says to use `toD`
  ([CAMEL-27065](https://issues.apache.org/jira/browse/CAMEL-27065)).
- **A memory leak in `throwException` (28,000 views):** when a route throws the same exception instance for every
  message, that instance kept the exceptions of all the earlier messages
  ([CAMEL-26980](https://issues.apache.org/jira/browse/CAMEL-26980)).
- **An FTP error that looked like an empty directory (26,000 views):** when the server refused to list the directory, the
  route polled forever, without files and without a log. Now the poll fails with the reply of the server
  ([CAMEL-26984](https://issues.apache.org/jira/browse/CAMEL-26984)).
- **Kafka commits that always failed (10,000 views):** since 4.22, an asynchronous manual commit after an aggregator
  failed every time, so no offset was committed while the route was running
  ([CAMEL-26978](https://issues.apache.org/jira/browse/CAMEL-26978)).

## Pick one

About 150 tickets are
[still open](https://issues.apache.org/jira/issues/?jql=project%20%3D%20CAMEL%20AND%20description%20~%20%22%5C%22review%20of%20Stack%20Overflow%20questions%5C%22%22%20AND%20resolution%20%3D%20Unresolved),
and most have no assignee. One example: `timer:daily?time=08:00:00&pattern=HH:mm:ss&fixedRate=true` does not wait for 8
o'clock, it runs every period it missed since 1970 ([CAMEL-28627](https://issues.apache.org/jira/browse/CAMEL-28627)).

Five contributors fixed 21 of the tickets in the first three days. Thank you
[ammachado](https://github.com/ammachado), [Ayush0612005](https://github.com/Ayush0612005),
[planby-hyeonjunpark](https://github.com/planby-hyeonjunpark), [bambambam](https://github.com/bambambam) and
[saravanakumar1987](https://github.com/saravanakumar1987)!

And if you land on an old answer, check the docs of your Camel version first. If something still looks wrong, ask on the
[mailing list or Zulip](/community/support/), or open a JIRA.
