# Dependencies and project setup

Part of the Apache Camel documentation for AI tools; the index is https://camel.apache.org/llms.txt. Read it before you write a `pom.xml`, a Gradle build or a dependency: the coordinates and the version are what models most often get wrong.

## Start with the Camel CLI: no build file at all

The Camel CLI is the fastest way to try Camel, to build a prototype, and to let an AI agent assist you. It is low-code: write the routes in the YAML DSL, and run them without a project, a `pom.xml` or a compile step:

```bash
curl -fsSL https://camel.apache.org/install.sh | sh
camel init hello.yaml
camel run hello.yaml
```

- `camel run` finds the components the routes use and downloads their artifacts in the matching version, so a YAML route needs no dependency list. `camel dev` adds hot reload: edit, save, and the running integration updates.
- An artifact the CLI cannot find from the routes, such as a JDBC driver or your own library, goes in `application.properties` next to the routes, `camel.jbang.dependencies=camel:sql,com.foo:acme:1.0`, or on the command line, `camel run route.yaml --dep=com.foo:acme:1.0`.
- The CLI runs the routes with its own Camel version. For another version, such as the user's LTS release, install the CLI of that version: `curl -fsSL https://camel.apache.org/install.sh | sh -s -- --version LTS`, or a number instead of `LTS`. Do not use `camel run --camel-version`: only a CLI that was installed with JBang accepts it. `camel export --camel-version` works with both.
- `--runtime=spring-boot` or `--runtime=quarkus` runs the routes on that runtime, as they will run in production.
- For an agent, this is the shortest loop: write the YAML, check it with `camel validate`, run it, and read the result with `camel status --json` and `camel trace`. The [Camel MCP server](https://camel.apache.org/manual/camel-jbang-mcp.md) gives the same tools to the agent. See [Camel CLI and TUI](https://camel.apache.org/llms/cli.md), [Getting Started](https://camel.apache.org/manual/camel-jbang-getting-started.md) and the [YAML DSL](https://camel.apache.org/components/next/others/yaml-dsl.md).

Prefer this to writing a build by hand. When the prototype works, Camel writes the project for you.

## Let Camel write the dependencies

Do not write Camel dependencies from memory. The Camel CLI knows which artifact each component is in and which versions belong together:

- [`camel export`](https://camel.apache.org/manual/camel-jbang-projects.md) turns the routes you ran with `camel run` into a Maven project, with the BOM, the starters or extensions, and the Spring Boot or Quarkus version set: `camel export --runtime=spring-boot --gav=com.example:my-app:1.0.0` (or `--runtime=quarkus`, or `--runtime=camel-main`).
- [`camel dependency list`](https://camel.apache.org/manual/jbang-commands/camel-jbang-dependency-list.md) prints the dependencies the routes in the current directory need, for a runtime and as Maven XML: `camel dependency list --runtime=spring-boot --output=maven`.
- The Camel MCP server returns the artifact of a component (`camel_catalog_doc`) and the artifact that holds a Java class (`camel_dependency_for_class`).

When you write a build by hand, use the rules below.

## Versions

- Every Camel artifact in a project has the same version. Import the BOM for that version and leave the version off each Camel dependency.
- The latest release is Camel <!-- version:latest -->, and the newest LTS release is Camel <!-- version:lts -->. If the user is on another version, use theirs; "Versions and documentation" in [llms.txt](https://camel.apache.org/llms.txt) lists the supported releases.
- Each Camel release is built for one Java baseline and one Spring Boot version, and "Versions and documentation" in llms.txt lists both. Do not pair a Camel version with another Spring Boot major version: Camel releases on Spring Boot 3 and on Spring Boot 4 are not interchangeable.

## Spring Boot

The BOM and the starters have the group id `org.apache.camel.springboot`, not `org.apache.camel`. Use the Spring Boot version the Camel release is built with, for example as the `spring-boot-starter-parent` version.

```xml
<dependencyManagement>
  <dependencies>
    <dependency>
      <groupId>org.apache.camel.springboot</groupId>
      <artifactId>camel-spring-boot-bom</artifactId>
      <version><!-- version:latest --></version>
      <type>pom</type>
      <scope>import</scope>
    </dependency>
  </dependencies>
</dependencyManagement>

<dependencies>
  <dependency>
    <groupId>org.apache.camel.springboot</groupId>
    <artifactId>camel-spring-boot-starter</artifactId>
  </dependency>
  <!-- one starter per component, no version -->
  <dependency>
    <groupId>org.apache.camel.springboot</groupId>
    <artifactId>camel-kafka-starter</artifactId>
  </dependency>
</dependencies>
```

Gradle:

```kotlin
dependencies {
    implementation(platform("org.apache.camel.springboot:camel-spring-boot-bom:<!-- version:latest -->"))
    implementation("org.apache.camel.springboot:camel-spring-boot-starter")
    implementation("org.apache.camel.springboot:camel-kafka-starter")
}
```

The starter of a component is its artifact id with `-starter` appended: the component in `camel-kafka` has the starter `camel-kafka-starter`. Use the starter, not the plain artifact, in a Spring Boot application.

## Quarkus

Camel Quarkus has its own version numbers, which follow Quarkus, not Camel. Do not use `camel-bom`, `camel-spring-boot-bom` or a Camel version in a Quarkus project. Import the Quarkus platform BOMs with the Quarkus platform version, which `quarkus create app` and code.quarkus.io set, and add the extensions without a version:

```xml
<dependencyManagement>
  <dependencies>
    <dependency>
      <groupId>io.quarkus.platform</groupId>
      <artifactId>quarkus-bom</artifactId>
      <version>${quarkus.platform.version}</version>
      <type>pom</type>
      <scope>import</scope>
    </dependency>
    <dependency>
      <groupId>io.quarkus.platform</groupId>
      <artifactId>quarkus-camel-bom</artifactId>
      <version>${quarkus.platform.version}</version>
      <type>pom</type>
      <scope>import</scope>
    </dependency>
  </dependencies>
</dependencyManagement>

<dependencies>
  <!-- one extension per component, no version -->
  <dependency>
    <groupId>org.apache.camel.quarkus</groupId>
    <artifactId>camel-quarkus-kafka</artifactId>
  </dependency>
</dependencies>
```

The extension of a component is `camel-quarkus-` followed by the artifact id without `camel-`: the component in `camel-kafka` has the extension `camel-quarkus-kafka`. Add one with `quarkus ext add camel-quarkus-kafka`. Not every component has an extension: check the [Camel Quarkus extensions](https://camel.apache.org/camel-quarkus/next/reference/index.md). See [Camel Quarkus dependency management](https://camel.apache.org/camel-quarkus/next/user-guide/dependency-management.md).

## Camel Main (standalone, no Spring Boot or Quarkus)

```xml
<dependencyManagement>
  <dependencies>
    <dependency>
      <groupId>org.apache.camel</groupId>
      <artifactId>camel-bom</artifactId>
      <version><!-- version:latest --></version>
      <type>pom</type>
      <scope>import</scope>
    </dependency>
  </dependencies>
</dependencyManagement>

<dependencies>
  <dependency>
    <groupId>org.apache.camel</groupId>
    <artifactId>camel-main</artifactId>
  </dependency>
  <dependency>
    <groupId>org.apache.camel</groupId>
    <artifactId>camel-kafka</artifactId>
  </dependency>
</dependencies>
```

## Which artifact holds a component

The artifact is usually `camel-<scheme>`, but not always: `sftp` and `ftps` are in `camel-ftp`, `https` is in `camel-http`. Even core endpoints such as `timer`, `direct` and `log` have their own artifacts (`camel-timer`, `camel-direct`, `camel-log`). Look the artifact up instead of guessing:

- the component's documentation page, for example https://camel.apache.org/components/next/kafka-component.md, gives its Maven coordinates
- the catalog JSON has it as `artifactId` under `component`, in `catalog/components/<scheme>.json` of the offline bundles
- the Camel MCP server and `camel dependency list`, as above
