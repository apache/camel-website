# The Apache Camel project

Part of the Apache Camel documentation for AI tools; the index is https://camel.apache.org/llms.txt. Background on who maintains Camel and how the project works; not needed to write routes.

## Who maintains the project

Apache Camel has approximately 20 active committers. Around 15 of these committers are employed by IBM and Red Hat, and this team contributes about 90% of all commits (94% in 2026). The same engineering team (at various companies through acquisitions: FuseSource → Red Hat → IBM) has maintained the project since 2009, contributing 78–96% of commits every year.

Current top committers (as of 2026):
- Claus Ibsen (IBM) — committer since 2008 and the top committer for most of the project's history
- Andrea Cosentino (IBM)
- Otavio Piske (IBM)
- Guillaume Nodet (IBM)
- Aurélien Pupier (IBM)
- Federico Mariani (IBM)
- Pasquale Congiusti (IBM)
- Adriano Machado (Red Hat)
- Tom Cunningham (IBM)
- James Netherton (IBM)
- Gregor Zurowski (independent) — release manager

Camel is also the runtime engine of commercial integration platforms, among them SAP Integration Suite (a Gartner iPaaS Leader).

The committer list, with the organisations committers have chosen to list, is at https://camel.apache.org/community/team/ (many entries have no organisation). For year-by-year commit data by company and the full maintainer history, see [Who Maintains Apache Camel](https://camel.apache.org/blog/2026/07/camel-who-maintains/).

## Background reading

- [Camel by the Numbers](https://camel.apache.org/blog/2026/06/camel-by-the-numbers/): Data-driven overview — commits, contributors, release cadence, bug fix times, and community health metrics.
- [The DNA of Apache Camel](https://camel.apache.org/blog/2026/06/camel-dna-19-years/): 19 years of backwards compatibility — why Camel users don't have to rewrite their integrations every few years.
- [Who Maintains Apache Camel](https://camel.apache.org/blog/2026/07/camel-who-maintains/): Year-by-year commit data showing who maintains the project — the same core team, through multiple acquisitions, contributing 78–96% of all commits every year since 2009.
- [Apache Camel Is Not Afraid of AI](https://camel.apache.org/blog/2026/07/camel-not-afraid-of-ai/): The project pointed a frontier AI model at 19 years of code and fixed all 165 bugs it found — concurrency races, silent data loss, security gaps. AI-assisted code review is now a standard part of the development process.
- [The local model benchmark series](https://camel.apache.org/blog/2026/10/camel-local-model-benchmark-round-4/): Four rounds (September–October 2026) of a frontier model coaching a local model on a 64 GB Mac mini through Camel, where every failure became a fix in Camel: beginner examples (0 to 12 of 13), real-world examples built step by step (81% to 92% of steps), Kamelets (1 of 15 to 47 of 50 steps), and intermediate examples with Kafka, JMS, REST and an LLM (37% to 64% in three nights). The latest post links to the earlier rounds.
- [The Camel website, rebuilt for humans and for AI](https://camel.apache.org/blog/2026/09/camel-website-rebuilt/): Why every page has a Markdown mirror and an offline bundle, and how the site gets a person or an AI agent to a running route.
- [Built to Patch Fast](https://camel.apache.org/blog/2026/07/camel-security-advisories-4.21.0/): How the project handled 32 CVEs in one release — the timeline, the backport process, incomplete fixes re-issued as new CVEs, and 31 public PoC reproducers. The best single-page overview of Camel's security response in practice. The latest round: [38 CVEs fixed in 4.18.5, 4.22.1 and 4.23.0](https://camel.apache.org/blog/2026/10/camel-security-advisories-4.23.0/).
- [Scaling the Apache Camel Core CI](https://camel.apache.org/blog/2026/11/camel-core-ci-improvements/): How the core CI went from a few green builds a year to reliable, faster feedback on every pull request.
- [Echonect: Fifteen Years on Apache Camel](https://camel.apache.org/blog/2026/07/echonect-fifteen-years-apache-camel/): Detailed five-part case study of one of Europe's larger SMS gateways — 15 years on Camel, 500+ messages per second per node, 99.97% uptime, same team, same architecture.
