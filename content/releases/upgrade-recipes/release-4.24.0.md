---
url: "/releases/upgrade-recipes-4.24.0/"
date: 2026-12-18
type: release-note
version: "4.24.0"
title: "Upgrade Recipes 4.24.0"
preview: ""
changelog: ""
category: "camel-upgrade-recipes"
jdk: [17,21,25]
---

This release brings the recipes for Camel and Camel Spring Boot 4.24.0, and upgrades to the latest patch release of both LTS lines: Camel 4.22.3 and Camel 4.18.6.

## What's new

- Recipes for [Camel 4.24](/manual/camel-4x-upgrade-guide-4_24.html), among them Java 21, Spring Boot 4.2, the removed `camel-ognl` component and the ibm-cos override bucket header.
- Patch recipes for Camel 4.22.3 and 4.18.6, such as the pubnub override channel and the OpenStack Swift headers.
- New 4.22 LTS recipes, `Camel422LTSMigrationRecipe` and `CamelSpringBoot422LTSMigrationRecipe`: they upgrade to Camel 4.22.3 and keep Camel Spring Boot applications on Spring Boot 4.1.
- The 4.18 LTS recipes now upgrade to Camel 4.18.6, and keep Camel Spring Boot applications on Spring Boot 3.5.
- The Spring Boot, Spring Framework, Spring Security and Spring Batch versions are only raised, never lowered: a version already at or above its target stays as it is, so running the recipes again no longer moves Spring Boot 4.2 back to 4.1.

## Which recipe to run

This release has the recipes for the 4.22 and 4.18 LTS lines, up to their latest patch releases, so use it also to upgrade to an LTS release.

| Upgrade to | Recipe artifact | Recipe |
|---|---|---|
| Camel 4.24.0 | `org.apache.camel.upgrade:camel-upgrade-recipes:4.24.0` | `org.apache.camel.upgrade.CamelMigrationRecipe` |
| Camel 4.22.3 (LTS) | `org.apache.camel.upgrade:camel-upgrade-recipes:4.24.0` | `org.apache.camel.upgrade.Camel422LTSMigrationRecipe` |
| Camel 4.18.6 (LTS) | `org.apache.camel.upgrade:camel-upgrade-recipes:4.24.0` | `org.apache.camel.upgrade.Camel418LTSMigrationRecipe` |
| Camel Spring Boot 4.24.0, Spring Boot 4.2.0 | `org.apache.camel.upgrade:camel-spring-boot-upgrade-recipes:4.24.0` | `org.apache.camel.upgrade.CamelSpringBootMigrationRecipe` |
| Camel Spring Boot 4.22.3 (LTS), Spring Boot 4.1.3 | `org.apache.camel.upgrade:camel-spring-boot-upgrade-recipes:4.24.0` | `org.apache.camel.upgrade.CamelSpringBoot422LTSMigrationRecipe` |
| Camel Spring Boot 4.18.6 (LTS), Spring Boot 3.5.16 | `org.apache.camel.upgrade:camel-spring-boot-upgrade-recipes:4.24.0` | `org.apache.camel.upgrade.CamelSpringBoot418LTSMigrationRecipe` |

These recipes include the migrations of the earlier Camel 4 releases, so they also help with an application several releases behind. They upgrade the Camel version of the project in the `pom.xml`, and for Camel Spring Boot the Spring Boot version too. The recipes of a single version, such as `org.apache.camel.upgrade.camel424.CamelMigrationRecipe`, migrate the changes of that version but do not upgrade the Camel version of the project.

## How to run

Commit your changes first, then run the command from the directory of the top-level `pom.xml` of the project.

To upgrade a Camel application to Camel 4.24.0:

```bash
mvn -U org.openrewrite.maven:rewrite-maven-plugin:6.46.1:run \
  -Drewrite.recipeArtifactCoordinates=org.apache.camel.upgrade:camel-upgrade-recipes:4.24.0 \
  -Drewrite.activeRecipes=org.apache.camel.upgrade.CamelMigrationRecipe
```

To upgrade a Camel Spring Boot application to Camel Spring Boot 4.24.0 and Spring Boot 4.2.0:

```bash
mvn -U org.openrewrite.maven:rewrite-maven-plugin:6.46.1:run \
  -Drewrite.recipeArtifactCoordinates=org.apache.camel.upgrade:camel-spring-boot-upgrade-recipes:4.24.0 \
  -Drewrite.activeRecipes=org.apache.camel.upgrade.CamelSpringBootMigrationRecipe
```

To upgrade to an LTS release, set `rewrite.activeRecipes` to its recipe from the table. For example, a Camel Spring Boot application to the 4.22 LTS:

```bash
mvn -U org.openrewrite.maven:rewrite-maven-plugin:6.46.1:run \
  -Drewrite.recipeArtifactCoordinates=org.apache.camel.upgrade:camel-spring-boot-upgrade-recipes:4.24.0 \
  -Drewrite.activeRecipes=org.apache.camel.upgrade.CamelSpringBoot422LTSMigrationRecipe
```

To preview the changes, replace `run` with `dryRun`: the project stays as it is, and the changes are written to `target/rewrite/rewrite.patch`.

Version 6.46.1 of the `rewrite-maven-plugin` matches the OpenRewrite release (8.89.0) these recipes are built with.

The [Camel CLI](/manual/camel-jbang-projects.html#_automated_updates_openrewrite) runs the latest recipe as well, for example `camel update run 4.24.0 --runtime=spring-boot`. It uses version 6.0.4 of the `rewrite-maven-plugin` by default, so add `--openRewriteVersion=6.46.1` (the 4.22 and 4.18 CLIs only accept this spelling). It does not run the LTS recipes: use the Maven commands above for those.

## Before and after the upgrade

- The recipes assist with the upgrade, they do not complete it. Read the [upgrade guides](/manual/camel-4x-upgrade-guide.html) of the versions in between, review the changes, then build and test the application.
- Where a change needs a decision, the recipes add a comment to the code instead of changing it. For example, they rename the ibm-cos and pubnub headers where a route sets them, and add a comment where the same file removes them, since that depends on which header the route means. Search the changes for these comments, but do not rely on them alone: the recipes do not recognize every form (a header set with `setHeaders` or through a static import, for example), so check the items of the upgrade guides too.
- The latest recipes move the application to Java 21, which Camel 4.24 requires, so build it with JDK 21 or later afterwards. The LTS recipes do not move it to Java 21; Camel 4.22 and 4.18 need Java 17 or later, so check the Java version of an application coming from Camel 3.
- The recipes are not meant for Camel Quarkus applications: upgrade those with the [Quarkus update tool](https://quarkus.io/guides/update-quarkus).

For more on the tool, see the [Apache Camel Upgrade Recipes Tool Manual](/manual/camel-upgrade-recipes-tool.html) and the [README](https://github.com/apache/camel-upgrade-recipes/blob/main/README.adoc).

## Full Release Notes

What each recipe covers, and what is left to do by hand, is listed in the [release notes](https://github.com/apache/camel-upgrade-recipes/blob/main/release_notes.adoc#4240) of the Camel Upgrade Recipes repository.
