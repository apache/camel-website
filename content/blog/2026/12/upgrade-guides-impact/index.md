---
title: "Finding your way in the Camel upgrade guides"
date: 2026-12-28
draft: false
authors: [davsclaus]
categories: ["Community", "AI"]
keywords: ["apache camel", "upgrade", "upgrade guide", "migration", "documentation", "ai", "mcp"]
preview: "Entries of the 4.x upgrade guides now start with their impact, headings say what changed, and you can filter a guide to the modules you use."
---

The Camel upgrade guides have grown. The [4.24 guide](/manual/camel-4x-upgrade-guide-4_24.html) has about 950
entries, and the 4.x guides together have close to 2,700. That is on purpose. A recent guide records every change that
an application could notice: a removed option, of course, but also a new default, a renamed header or a different
error message. When you upgrade you should not find out about a change from a failing test in production.

A guide that is complete is also long. So we have made three changes to all 4.x guides that make them easier to
navigate, for people and for the AI tools that help with an upgrade.

## Every entry starts with its impact

Under each heading there is now a badge that says what happens to an application that upgrades and changes nothing:

- <span class="upgrade-impact-breaking">Breaking</span>: the application fails to compile, to start or at
  runtime, or gives a wrong result, unless you change code or configuration. For example a removed or renamed
  option, header, class or component.
- <span class="upgrade-impact-behavior">Behavior change</span>: the application still works, but behaves
  differently, such as a changed default, output or header value. Check whether you rely on it; usually you
  change nothing.
- <span class="upgrade-impact-deprecation">Deprecation</span>: something is deprecated and works as before. Plan
  to move off it before it is removed.
- <span class="upgrade-impact-info">Good to know</span>: no action, such as a library upgrade without API changes
  for you, or a fix of something that failed before.

Of the 949 entries in the 4.24 guide, 250 are Breaking and 20 are Deprecations. The other 679 are behavior changes
and good-to-know entries, worth a look but rarely a reason to change your code. Read the Breaking entries first.

The number of Breaking entries in recent releases is high, and part of the reason is security. This year has brought
a wave of reported vulnerabilities, and with the fixes we hardened Camel to be more secure out of the box: headers
outside the `Camel` namespace are renamed so the default header filters cover them, unsafe deserialization is blocked,
and stricter defaults refuse input that was accepted before. Each of those can break an application that relied on
the old behavior, so each one gets an entry. We expect the number to go down once we are past this wave.

The [upgrade guide overview](/manual/camel-4x-upgrade-guide.html) explains the impacts, and which guides to read when
you upgrade across several releases.

## Every heading says what changed

The headings follow one pattern: the module, then what changed. The impact is left to the badge. A few examples of
headings before and after:

| Before | After |
|---|---|
| camel-kafka | camel-kafka - recordMetadata defaults to false |
| camel-atmosphere-websocket - potential breaking change | camel-atmosphere-websocket - header names renamed |
| camel-jbang | Camel CLI - camel-k commands and the `--source` option removed |

When a change touches many modules, the theme comes first, as in `Jackson 3 - camel-kafka`. The entries of a theme
stay together, and each heading still tells you what it is about.

This makes the page easy to scan. The table of contents at the side of the page lists the same headings, so it works
as an index too.

## Filter the guide to what you use

Each guide now tells you up front how many entries it has per impact. For the longer guides there is also a box to
filter them. Type `kafka` in the 4.24 guide, and 15 of the 949 entries are left. The counts on the badges follow what
you type:

![The filter of the 4.24 upgrade guide with the word kafka: 15 of 949 entries, 3 of them Breaking and 12 a Behavior change](filter.png)

The badges are buttons. Click <span class="upgrade-impact-breaking">Breaking</span> as well, and you have the 3 entries
to read first. The filter looks at the headings. When other entries only mention the word in their text, a link below
the badges adds them.

So go through the modules your application uses one by one, instead of reading the guide from start to end.

## Made for AI tools as well

People skim, but an AI that helps with an upgrade reads everything, and a complete guide is exactly what it needs.
"The header `CamelAzureCosmosDbRecourseId` is now `CamelAzureCosmosDbResourceId`" is easy for a model to apply, but
only when it knows about it.

The badges and the regular headings give a tool structure to work with. It can pick the entries for the modules your
project uses, apply the Breaking ones, and list the behavior changes for you to check, instead of guessing from the
prose.

You can use this today:

- Every documentation page is available as Markdown: replace `.html` with `.md` in the URL. Point your AI coding
  assistant at the guides between the release you use and the release you upgrade to.
- The [Camel MCP server](/manual/camel-jbang-mcp.html) comes with the guides of its release. Its
  `camel_migration_guide_search` tool searches them for a component or a term.

The next step is a proposal to ship the guides as data in the Camel catalog: one JSON entry per change, with the
release that brings it, the components it is about and its impact. The Camel CLI, the MCP server, an IDE plugin or
an AI can then list exactly the entries between two versions, without parsing AsciiDoc. You can read the
[design](https://github.com/apache/camel/blob/main/design/upgrade-guides-as-data.adoc) on GitHub.

## Tell us what you miss

If an entry has the wrong impact, a heading does not say what changed, or you hit a change on upgrade that the guide
does not mention, please tell us in a [Camel JIRA](https://issues.apache.org/jira/browse/CAMEL) issue or on the
[mailing list](/community/mailing-list/). The guides are only as useful as they are complete.
