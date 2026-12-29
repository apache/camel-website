# Upgrading to a newer Camel version

Part of the Apache Camel documentation for AI tools; the index is https://camel.apache.org/llms.txt. How to upgrade an existing Camel 4 application, and where to get the changes that concern it, as text or as JSON.

Do not upgrade from memory: a Camel release has hundreds of changes, and most of them are about components the application does not use. Get the list for the project first.

**Recommended for an AI agent:** work from that list. It has the documented changes that concern the project, with what to do about them, and you can apply them to the code in front of you. The OpenRewrite [upgrade recipes](https://camel.apache.org/manual/camel-upgrade-recipes-tool.md) are still there and useful, above all for people and for many projects at once, but they only make the changes that can be automated. You can use both.

## Get the changes that concern the project

Use the first of these that is available:

1. **Camel CLI, since Camel 4.25**: run `camel update check <version> --json --details` in the directory with the `pom.xml`. It reads the project, changes nothing, and prints one JSON document: the Java version the target needs, the security advisories the upgrade fixes, the components in use that are removed or deprecated, and the notes of the upgrade guides about what the project uses, with their text. Leave out `--details` for the titles and summaries only. See [Checking an update](https://camel.apache.org/manual/camel-jbang-projects.md).
2. **Camel MCP server, since Camel 4.25**: the tool `camel_migration_check` gives the same report for a project directory. The first answer has the titles; call it again with `filter` for the text of the notes that can apply.
3. **The JSON files**, without the Camel CLI: see The upgrade guides as JSON below.
4. **The Markdown pages**, also for a Camel CLI older than 4.25: the [Camel 4.x Upgrade Guide](https://camel.apache.org/manual/camel-4x-upgrade-guide.md) links to one page per release, such as [4.24](https://camel.apache.org/manual/camel-4x-upgrade-guide-4_24.md). Read every guide after the version in use, up to and including the target. The pages are long: search them for the components of the project (such as `camel-kafka`), and read the entries about `camel-core`, `camel-api`, `camel-main` and the DSL in use as well.

A component that only another library brings in is not seen by the check. When the build fails on something the report does not have, search the guides for the class or option in the error.

## The upgrade guides as JSON

Since Camel 4.25, the `org.apache.camel:camel-catalog` JAR has every Camel 4.x upgrade guide up to its own release as JSON, in `org/apache/camel/catalog/upgrade-guides/`. The Camel CLI, the TUI and the MCP server use the same files. The JAR of a newer release than the target works too, as it has the older guides. `index.json` lists the files, and each file is an array of entries:

```bash
V=4.25.0
curl -fsSO https://repo1.maven.org/maven2/org/apache/camel/camel-catalog/$V/camel-catalog-$V.jar
unzip -p camel-catalog-$V.jar org/apache/camel/catalog/upgrade-guides/camel-4x-upgrade-guide-4_24.json \
  | jq '[.[] | select(.to == "4.24" and (.components // [] | index("camel-kafka"))) | {impact, title, text, url}]'
```

- `from` and `to`: the upgrade the entry is about, such as `4.23` and `4.24`, or `4.22.2` and `4.22.3` for a patch release.
- `components`: the artifacts, such as `camel-kafka`. Not set for an entry about no single module; read those too.
- `impact`: `breaking` (the application fails or gives a wrong result), `behavior` (works, but differently), `deprecation`, or `info`. Start with `breaking`.
- `kind`: `change`, `deprecation` or `removal`.
- `change`: entries with the same value are the same change, such as one that is also in a patch release of an LTS line. Handle it once.
- `title`, `summary`, `text` (the whole entry as Markdown) and `url`.

## Do the upgrade

1. **Start from a project that builds**, with its tests passing and the work committed. If there are no tests for a route that the upgrade touches, write them first, against the old version.
2. **Find the versions.** The Camel version in use is in the `pom.xml`, a parent or a BOM; for Quarkus it follows from the Quarkus platform version. If the user names no target, suggest the latest LTS release: see Versions and documentation in [llms.txt](https://camel.apache.org/llms.txt).
3. **Check the Java version** the target needs. Camel 4.24 and newer need Java 21.
4. **Get the changes** as above, and tell the user which ones look relevant before you edit.
5. **Set the new version** in the property, parent or BOM where the project has it; for Quarkus, the version of the Quarkus platform. Or let the upgrade recipes do it, with a part of the other changes: `camel update run <version> --dry-run`, then without `--dry-run`, and `--runtime=spring-boot` or `--runtime=quarkus` for those. They do not replace the next step.
6. **Go through the changes one by one.** For each, search the code and the configuration for the option, class, header or default it names. Change the code only when it is used. A note about a component in use is often about an option the project does not set.
7. **Build, run the tests, and start the application.** Read the log for warnings about deprecated options. `camel validate` checks route files against the catalog.
8. **Report** what you changed and for which entry (with its `url`), what you looked at and left alone, and what the user must check by hand, such as a changed default that no test covers.

From Camel 3, do the [Camel 3.x to 4.0 Migration Guide](https://camel.apache.org/manual/camel-4-migration-guide.md) first. The JSON has the 4.x guides only.
