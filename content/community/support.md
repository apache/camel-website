---
title: "Support"
---

## Getting help

If you run into a problem with Camel, ask on the [mailing list](/community/mailing-list/) or in the
[Zulip chat](https://camel.zulipchat.com). Questions there reach the whole community, so you
usually get an answer faster than from any single person, and the answer helps the next person
with the same question.

Many questions are already answered in the [FAQ](/manual/faq/index.html), the
[user manual](/manual/) and the [component reference](/components/next/), and searching the
mailing list archives often turns up an earlier discussion.

### Check that your version is supported

Bug and security fixes go into the supported release lines only. Before reporting a problem,
check that your Camel version is on the list of [supported releases](/download/). If it is not,
please try a supported release first: the problem may already be fixed, and a fix for an
unsupported version will not be released.

### Reporting bugs

When you are fairly sure you have found a bug in Camel, open an issue in the
[issue tracker](https://issues.apache.org/jira/browse/CAMEL). If you are not sure whether it is a
bug, a missing feature or a configuration question, ask on the mailing list or Zulip first: the
community can help you tell, and a good discussion makes a better issue.

To create an issue you need a JIRA account, which you can
[request here](https://selfserve.apache.org/jira-account.html). Please say briefly in the request
which bug or feature you want to report: requests that give no reason are rejected, to keep
spam accounts out.

Please keep conversations about Camel on the public mailing lists and chat, rather than emailing
members of the Camel team directly. Answers given in public help everyone, and more people can
help you there.

### Reporting security issues

If you have found a security issue in Camel, please report it privately to the Apache Software
Foundation [security team](https://www.apache.org/security/), and do not share the details in
public (chat, issues, or the user and developer mailing lists). The
[Security Model](/manual/security-model.html) explains what Camel considers a vulnerability. We
will look at your report as soon as possible, and may contact you for more details. Published
advisories are listed on the [security page](/security/).

### Other places to ask

Outside Apache, [Stack Overflow](https://stackoverflow.com/questions/tagged/apache-camel) has many
answered Apache Camel questions, and blogs and articles cover a lot of common use cases.

### Using deprecated components

Deprecated components are *not* supported, and bugs in them may not be fixed. Please plan to move
away from any deprecated component you use. Each component's page in the
[component reference](/components/next/) says whether it is deprecated.

## What to include in a report

The more we know, the faster we can find the cause. The **most important information** is the
**version of Apache Camel** you are using. Please also include:

* the versions of the other software involved, such as Spring Boot or Quarkus
* the platform and JDK version
* the runtime or container you use, if any, and its version
* the full stack trace: an exception is often wrapped in others, and the cause near the bottom
  usually explains the error better than the first lines
* log output; enabling DEBUG logging for the `org.apache.camel` package can help
* your routes and configuration
* whether it worked before, and what changed
* whether it still happens on the latest release, or on the latest SNAPSHOT build
* whether the issue has already been reported or discussed: search the mailing list archives, the
  "known issues" in the release notes and the issue tracker

## How to get help faster

* Provide a JUnit test case, or a small project, that reproduces the problem.
* [Submit a fix](/community/contributing/) for the bug. Contributions are very welcome.
* For memory or performance problems, attach the profiler output to the issue (zipped if it is
  large). For example, run `jcmd`, `jfr` (JDK Flight Recorder), `perf`, async-profiler, JProfiler
  or YourKit on your application. For a memory leak, telling us which classes take up the memory
  usually points straight at the cause.

## Commercial support

Camel is an open source project, and help in the community is given by volunteers, so the time
anyone can spend on a single problem is limited. If you need priority help, training, mentoring or
24x7 production support, see the companies that offer
[commercial Camel support](/manual/commercial-camel-offerings.html).
