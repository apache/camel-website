---
title: "Camel 2026 in Numbers"
date: 2027-01-01
authors: [davsclaus]
categories: ["Community"]
keywords: ["apache camel", "open source", "community", "project statistics", "annual review", "ai"]
preview: Quick summary of the Apache Camel project in 2026 by numbers, the year AI coding assistants joined the project
---

It's the time of the year when we take a look back at 2026, and compile a brief summary (by numbers) of the Apache Camel project(s).

You can find previous year [2025 numbers here](/blog/2026/01/2025-numbers/).

This year the numbers look different. For years the commit count slowly went down, and in 2026 it went up more than 2.5 times.
The reason is AI coding assistants, and we have a section about that below.

## Camel 2026 in Numbers

Number of Camel Core / Camel Spring Boot releases in 2026: **25**

Number of Camel Quarkus releases in 2026: **19**

Number of Camel Kamelets releases in 2026: **14**

Number of Camel K releases in 2026: **8**

Number of Camel Upgrade Recipes releases in 2026: **7**

Number of Camel Karaf releases in 2026: **6**

Number of Camel Karavan releases in 2026: **4**

Number of Camel Kafka Connector releases in 2026: **3**

Number of commits in 2026: **11982** [1] (2025: 4440)

Total number of JIRA tickets created at end of 2026: **29106**

Number of JIRA tickets created in 2026: **6293** (2025: 1232)

Number of JIRA tickets resolved in 2026: **6164** (2025: 1233)

Number of stars on GitHub at end of 2026: **6465**

Total number of commits at end of 2026: **89984**

Total number of contributors (git authors) at end of 2026: **1612** [3]

Number of individual committers doing commits in 2026: **206** [2] (2025: 144)

Number of first-time contributors in 2026: **115** (2025: 60)

Number of closed pull requests at end of 2026: **33032**

Number of closed pull requests in 2026: **12452** (2025: 3961)

Number of security advisories (CVEs) published in 2026: **167** (2025: 3)

Number of blog posts in 2026: **126**

Number of users in [Apache Camel LinkedIn](https://www.linkedin.com/groups/2447439/) group at end of 2026: **5996** (2025: 5756)

## The AI year

Git commits can carry a `Co-authored-by` trailer that names an AI coding assistant. In 2025 there were none.
In 2026, **6784** commits have such a trailer, made by **109** different people.

Leaving out the 2448 automated commits from Dependabot and GitHub Actions, that is **71%** of all the commits people made in 2026.
And the share grew during the year: from 0% in January, to around 80% or more from July, and **91%** in the last quarter.

| Month | Commits | Commits by people | With AI co-author |
|---|---|---|---|
| January | 689 | 525 | 0 (0%) |
| February | 558 | 426 | 0 (0%) |
| March | 636 | 374 | 94 (25%) |
| April | 505 | 277 | 81 (29%) |
| May | 687 | 464 | 133 (29%) |
| June | 669 | 412 | 234 (57%) |
| July | 962 | 755 | 645 (85%) |
| August | 611 | 380 | 300 (79%) |
| September | 1061 | 819 | 664 (81%) |
| October | 1517 | 1304 | 1232 (94%) |
| November | 2223 | 2072 | 1820 (88%) |
| December | 1864 | 1726 | 1581 (92%) |

These numbers are a minimum: not everybody adds the trailer. Here at the end of 2026, almost all work on Camel is AI-assisted.

Most of the trailers name Claude (6170 commits), followed by IBM Bob (360), OpenAI Codex (188), Cursor (78), Google Antigravity (29), GitHub Copilot (7) and Gemini (2).

The work is still done by people. Every commit has a human author who asked for the change,
reviewed it, and is responsible for it. And the number of people grew as well: 206 committers and 115 first-time
contributors, up from 144 and 60 in 2025.

The same tools were used to look for security problems, which is why 2026 had 167 security advisories, compared to
3 the year before. The [security page](/security/) lists them all. Of the 167, 3 are critical, 55 high, 107 medium and 2 low.

```
#1 git shortlog -ns --since 2026-01-01T00:00:00Z --until 2027-01-01T00:00:00Z | cut -c1-7 | awk '{ SUM += $1} END { print SUM }'
#2 git shortlog --since 2026-01-01T00:00:00Z --until 2027-01-01T00:00:00Z -ns | wc -l
#3 git shortlog -ns | wc -l
```
