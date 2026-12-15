---
title: "A new search on the Camel website"
date: 2026-12-15
draft: false
authors: [davsclaus]
categories: ["Community"]
keywords: ["apache camel", "website", "search", "documentation", "algolia", "privacy"]
preview: "The search box on camel.apache.org now runs on our own index, built with the site. It finds the right page more often, needs no third-party service, and lets you pick the Camel version."
---

The search box on camel.apache.org has a new engine. Until a few days ago every query went to Algolia DocSearch, which
crawled the site on its own schedule. Now the site builds its own search index when it is published, and your browser
searches it. No query leaves camel.apache.org.

Open it with the search button in the header, or press Ctrl+K (⌘K on a Mac) or `/` on any page.

## It finds the right page

Before switching we ran 20 common queries, such as `kafka`, `split`, `rest dsl`, `error handler`, `jbang` and
`health check`, against both searches. With Algolia the first result was the page you would want for 2 of them. With
the new search it is for all 20.

A few things help with that:

- **Camel names come first.** The index knows the names of every component, EIP, language, data format and Kamelet.
  Searching `kafka` gives the Kafka component, `split` the Split EIP, and `aws2-s3` its component page, rather than a
  section of an old upgrade guide.
- **Typos are forgiven.** `kafak`, `agregator` and `helth check` still find their page.
- **Results link to the section.** When a heading matches, the result takes you straight to it.
- **The core docs rank first.** Upgrade guides, blog posts, and the Camel Quarkus and Camel Spring Boot pages still
  show up, but below the core page for the same topic.

## Search the version you use

The search dialog has a **Version** picker. On a page of the 4.18.x docs the search covers 4.18.x, so a reader on
Camel 4.18 LTS finds the component page of their release, not the newest one. Elsewhere it covers the newest release.
You can switch to any supported LTS line or to `next`, and a line leaves the picker by itself when it reaches end of
life.

## Small and fast

The index is a set of small static files on the website itself. A query downloads only the parts it needs, about
10 KB on average, where an Algolia response was about 150 KB. There is no external service to depend on, and the
website no longer needs a third-party exception for search in its content security policy.

The index covers the titles, headings and descriptions of the pages, not their full text. So a question that only the
body of a page answers may not find it. If a search does not give you the page you expected, please tell us in a
[GitHub issue](https://github.com/apache/camel-website/issues), with the query and the page you were looking for.
