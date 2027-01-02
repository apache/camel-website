---
title: "Downloads"
description: "Download Apache Camel and its sub-projects: latest and LTS releases, the Camel CLI, source archives, SBOMs and verification instructions."
# The Markdown copy (download/index.md, for AI tools) is rendered by
# layouts/download/list.markdown.md
outputs: [html, rss, markdown]
cli_command: "curl -fsSL https://camel.apache.org/install.sh | sh"
sbom_card_body: "Every release since 4.0.3 includes PGP-signed CycloneDX SBOMs (JSON and XML) listed alongside the source download above. Feed them into tools like [OWASP Dependency-Track](https://dependencytrack.org/) for automated vulnerability scanning, or see [Generating SBOMs](/manual/sbom.html) for your own application."
verify_card_body: "You can verify your download by following these [procedures](http://www.apache.org/info/verification.html) and using these [KEYS](https://www.apache.org/dist/camel/KEYS)."
---

Apache Camel is an open source integration framework for Java. A route reads from one system, transforms the message, and sends it to another, with 350+ connectors, error handling and retries. You write routes in Java, YAML or XML, and run them on Spring Boot, Quarkus or standalone.

**New to Camel?** You do not need the source archives on this page. Install the [Camel CLI](/download/camel-cli-launcher/) and follow [Getting Started](/manual/getting-started.html) to run your first route. In a Maven or Gradle project, the build downloads Camel from Maven Central. [Why Camel](/why-camel/) says when Camel fits, and when another tool is the better choice.

**Which version?** Unless you need the latest features, consider a Long Term Support (LTS) version. It gets bug and security fixes for a longer time, up to one year.

There is a new release almost every month. We work to keep releases backward compatible, but a release can have breaking changes. [Migration and Upgrade](/manual/migration-and-upgrade.html) in the user manual lists them, and the *What's New* posts on the [blog](/blog/) show what is new.

To prepare for the next LTS version, test the latest release with a less critical project, or run your tests with it. Please [report any issues](/community/contributing/), so we can fix them in time for the LTS version.

This page has only the supported releases. Older releases are in the [Releases archive](/releases/).

**Note:** Apache Camel Spring Boot is released together with Apache Camel (core) and uses the same version number.
