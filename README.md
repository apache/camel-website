![Jenkins](https://img.shields.io/jenkins/build?jobUrl=https%3A%2F%2Fci-builds.apache.org%2Fjob%2FCamel%2Fjob%2FCamel.website%2Fjob%2Fmain%2F&label=Master%20build)

# Apache Camel Website <img alt="Apache Camel" src="antora-ui-camel/src/img/logo-d.svg" height="30 px">

This is a site generator project for Apache Camel. It generates static HTML and
resources that are to be published.

Tools used to generate the website:
 - [Git](https://git-scm.com/) a source code management tool used to fetch document sources from different
   github repositories.
 - [Node.js](https://nodejs.org/) a JavaScript runtime used to build the website. You will need to use Node.js version 22.12+.
 - [yarn](https://yarnpkg.com/) a blazing fast dependency and package manager tool used to download
   and manage required libraries.
 - (installed via yarn) [Gulp](http://gulpjs.com/) a task automation tool. Used to build the Camel
   Antora UI theme.
 - (installed via yarn) [Hugo](https://gohugo.io) a static site generator. Simplified, it takes the
   documentation from the `content` directory and applies templates from `layouts`
   directory and together with any resources in `static` directory generates output in
   the `public` directory.
 - (installed via yarn) [Antora](https://antora.org/) a documentation site generator. It uses
   Asciidoc documents from different sources in the [Camel](https://github.com/apache/camel),
   [Camel K](https://github.com/apache/camel-k) and [Camel Quarkus](https://github.com/apache/camel-quarkus)
   repositories where user manual and component reference documentation resides and renders them for inclusion in this
   website.
 - (optional) [Maven](https://maven.apache.org/) a build tool used to run the complete website generating process.

## Build with Node and yarn

You can build the website locally using the tools `Node.js` and `yarn`.

If you can not use these tools on your local machine for some reason you can also build the website using Maven as
described in section ["Build with Maven"](#build-with-maven).

### Preparing the tools

### Chocolatey

For windows users, a beginning step to install yarn and nvm on your local system is through installing chocolatey.

An easy step to step guide to install chocolatey on your local system is as follows:
1. Open cmd/powershell and run it as administrator.

2. Install with cmd.exe

        > @"%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -InputFormat None -ExecutionPolicy Bypass -Command " [System.Net.ServicePointManager]::SecurityProtocol = 3072; iex ((New-Object System.Net.WebClient).DownloadString('https://chocolatey.org/install.ps1'))" && SET "PATH=%PATH%;%ALLUSERSPROFILE%\chocolatey\bin"

3. Install with PowerShell.exe

        > Set-ExecutionPolicy Bypass -Scope Process -Force; [System.Net.ServicePointManager]::SecurityProtocol = [System.Net.ServicePointManager]::SecurityProtocol -bor 3072; iex ((New-Object System.Net.WebClient).DownloadString('https://chocolatey.org/install.ps1'))

#### Node

Make sure that you have Node.js (herein "`Node`") installed.

    $ node --version

If this command fails with an error, you do not have Node installed.

This project requires the Node LTS version 22.12+ (e.g., v22.14.0).

Please make sure to have a suitable version of Node installed. You have several options to install
Node on your machine.

### Installation of nvm on Linux/Mac OS

- Install using the Node version manager [nvm](https://github.com/creationix/nvm)
- Install using [Homebrew](https://brew.sh/) and [Node formulae](https://formulae.brew.sh/formula/node)
- Install from official [Node packages](https://nodejs.org/en/download/)

An easy step to step guide to install nvm and install node v22 on your local system is as follows:

    $ touch ~/.bash_profile
    $ curl -o- https://raw.githubusercontent.com/creationix/nvm/v0.39.7/install.sh | bash
    $ source ~/.nvm/nvm.sh
    $ nvm install 22


Note - If you have a different Node version installed, you can use the following command to switch to
Node LTS version 22 (recommended, but any version 22.12+ will work).

    $ nvm use 22

### Installation of nvm on Windows

Note - The following steps need to be ran on cmd as administrator only.

An easy step to step guide to install nvm and install node v22 on your local system is as follows:

    > choco install nvm
    > nvm install 22

Note - If you have a different Node version installed, you can use the following command to switch to
Node LTS version 22 (recommended, but any version 22.12+ will work).

    > nvm use 22


Now that you have Node 20 installed, you can proceed with checking the Yarn installation.

#### Yarn

Follow [the documentation on installing](https://yarnpkg.com/en/docs/install) Yarn for your Operating system.

> Note: For windows users, run on cmd as administrator and install yarn through chocolatey.

#### Clone and Initialize the project

Clone the Apache Camel Website project using git:

    $ git clone https://github.com/apache/camel-website.git

The command above clones the Apache Camel Website project. After that you can switch to the new
project directory on your filesystem.

## Build the website and Antora theme

Some of the content for the website is derived from the data received from GitHub API: the blog author names and
the resolved issues of the Camel K, Camel Quarkus, Camel Kafka Connector and Camel Karaf release notes. Without
credentials GitHub allows 60 requests per hour, and a full build needs several hundred, so a build without them fails
with errors like:

    ERROR Unable to fetch https://api.github.com/users/...: ... Forbidden. Set GITHUB_TOKEN to a GitHub token for a higher API rate limit, see README.md.

Set the following environment variable (a token without any scopes is enough, as only public data is read):

 - `GITHUB_TOKEN=<personal access token>`

If you use the [GitHub CLI](https://cli.github.com/), you can reuse its token:

    $ GITHUB_TOKEN=$(gh auth token) yarn build:hugo

Or set the following pair of environment variables:

 - `HUGO_PARAMS_GitHubUsername=<GitHub username>`
 - `HUGO_PARAMS_GitHubToken=<GitHub token>`

These values are used by Hugo when building or running in development mode (`yarn preview:hugo`) or building the
website (`yarn build:hugo` or `yarn build-all`) to access GitHub API with a higher rate limit. The responses are cached
for 12 hours in the Hugo cache directory (`.hugo_data`, or `HUGO_CACHE_DIR`, for `yarn build:hugo`), so rebuilds do not query GitHub again.

**NOTE**: When you clone the `camel-website` repository the binaries present in the Yarn PnP cache or in the
`.yarn/unplugged` directories are built for x86-64 Linux, so if you're running on a different architecture or OS
run `yarn workspaces foreach rebuild` to rebuild the binaries.

We're using yarn [workspaces](https://yarnpkg.com/features/workspaces) to build both the theme and the website run `build-all` script, for example:

    $ yarn build-all

That will build the Antora theme (from antora-ui-camel directory) and the website. Result of the build can be seen in the `public` directory.

## Build the Antora Camel UI theme

The theme sources are located inside [Project root directory/antora-ui-camel](antora-ui-camel). So first switch to that directory:

    $ cd antora-ui-camel

In that directory execute:

    $ yarn build   # to perform the ui theme build

You should see the Antora theme bundle generated in in `antora-ui-camel/build/ui-bundle.zip`.

In case `yarn build` raises error, run `yarn format` to format the code and re-run `yarn build` to build your bundle successfully.

The Camel Antora UI theme should not be a subject to change very frequently. So you might execute this once and
never come back.

## Build the website content

Building the website requires the built Antora Camel UI theme bundle from above. Please check that
the theme bundle exists in [antora-ui-camel/build/ui-bundle.zip](antora-ui-camel).

To build the website go to the project root directory and run:

    $ yarn build   # to perform the build


In case `yarn build` throws the error: **JavaScript heap out of memory**, the issue can be resolved by increasing the memory used by node.js by setting `NODE_OPTIONS` environment variable to include `--max_old_space_size`, for example to increase the old space to 4GB do:

```shell
$ export NODE_OPTIONS="--max_old_space_size=4096"
```
This should fetch doc sources for [Camel](https://github.com/apache/camel) and [Camel K](https://github.com/apache/camel-k)
and generate the website with Hugo. You should see the generated website in the `public` directory.

## Preview website locally

You can preview the Apache Camel website on your local machine once you have the generated website available in
the `public` directory.

Hugo can start a simple web server serving the generated site content so you can view it in your favorite browser.

Simply call

    $ yarn preview

and you will be provided with a web server running the site on [http://localhost:1313/](http://localhost:1313/)

Point your favorite browser to `http://localhost:1313/` and you will see the Apache Camel website.

Changes that are made to the content managed by Hugo (i.e. content, layouts, config.toml) are applied automatically and reloaded in the browser. To make changes to the content managed by Antora, a rebuild needs to be done. The same is true for the CSS changes in the `antora-ui-camel`. To rebuild you can run, in another terminal window, from the root directory of the website:

    $ (cd antora-ui-camel && yarn build) && yarn antora  --clean --fetch antora-playbook.yml

This will build the `antora-ui-camel` which holds all the CSS and JavaScript, and then rebuild the documentation, resulting in an updated content in the `documentation` directory.

To iterate quickly, it's easier to make changes directly in the browser tooling and then bring the changes over to the CSS files after the fact.

## Working on documentation (asciidoc) content

To build the documentation we pull the content of git repositories (see `antora-playbook.yml`), so to make changes locally and have them built or previewed without those changes being merged to Camel git repositories you need to adapt the `antora-playbook.yml` file.

For example to work on the user manual locally change the `content`, `sources` to point to `HEAD` of your local git repository, in this example located in `../camel`:

```yaml
content:
  sources:

    - url: ../camel
      branches: HEAD
      start_paths:
        # manual
        - docs/user-manual
```

Now you can run `yarn build:antora` or `yarn preview` and see the locally made changes. More details on this you can find in the Antora [documentation](https://docs.antora.org/antora/2.3/playbook/content-source-url/#local-urls).

Typical workflow is to run the `yarn preview` in one command line session and then rebuild the Antora documentation by running `yarn build:antora` for the documentation to be refreshed.

TIP: We pull in several git repositories and build several versions (branches) of documentation from them, time can be saved by removing sources for the documentation not worked on. Though be careful about inter-dependencies, for example several documents in the component reference point to the user manual.

## CAMEL_ENV environment variable

Setting the `CAMEL_ENV` changes the output of the website build slightly, possible values are `development` (set by default if `CAMEL_ENV` is unset), `production` or `netlify`.

To run the optimizations, which currently consist of running [html-minifier](https://github.com/j9t/html-minifier) to reduce the size of generated HTML documents, set the `CAMEL_ENV` environment variable to `production`, for example:

    $ CAMEL_ENV=production yarn build

When build is performed on Netlify, we set it to `netlify` to add the link to Netlify required by Netlify's open source policy.

## Contribute changes

The Apache Camel website is composed of different sources. So where to add and contribute changes in particular?

### Changes on the website

#### Menu

The site main menu is defined in the top level configuration [config.toml](config.toml). You can add/change
menu items there.

#### Content

The basic website content is located in [content](content). You can find several different directorys representing different
areas of the website:

- [docs](content/docs): Getting started, user manual, component reference
- [download](content/download): Download Camel artifacts
- [blog](content/blog): Blog posts
- [community](content/community): Support, contributing, articles, etc.
- [projects](content/projects): Subproject information (e.g. Camel K)
- [security](content/security): Security information and advisories
- [releases](content/releases): Release notes

#### Adding new blog post

Use the `blog` archetype to create a new markdown content file in `content/blog`:

    $ yarn hugo new --kind blog blog/YYYY/MM/PostName/index.md # replace YYYY with the year, MM with the month and PostName with the actual name

Put a nice featured image in `content/blog/YYYY/MM/PostName/featured.png` and edit `content/blog/YYYY/MM/PostName/index.md` filling in the details.

The final generated URL would be something like `https://camel.apache.org/blog/2020/05/MyNewPost/`.

Don't forget to remove `draft: true` to publish the blog post.

The front matter is checked by `test/blog-front-matter-test.js` (part of `yarn test` and CI):

- `title` and `preview` are set. `preview` is the meta description in search results and the text on the blog card,
  so keep it to 160 characters at most (enforced for posts dated from 2026-12-09).
- `date` is `YYYY-MM-DD`.
- `authors` are lowercase GitHub handles, for example `[davsclaus, croway]`.
- `categories` are taken from [data/blog-categories.yaml](data/blog-categories.yaml). To add a category, add it there
  first.

##### Editorial bar

You are welcome to write a post with AI, but a human must direct it. A post that is one-shot AI output published as-is will be sent back.

- Read the whole post before you open the pull request. If you wouldn't read it to the end yourself, it isn't done.
- Keep iterating, by prompting or by hand, until the post is short and readable. Cut the padding, the repetition and the paragraphs that only repeat what came before.
- Check every claim, number and code sample. You are the one vouching for them.

Reviewers will push back on bloated posts, just as they would on bloated code. The blog listing shows each post's reading time, so readers see the length before they open it.

#### Adding new security advisory content

Use the `security-advisory` archetype to create a new markdown content file in `content/security`:

    $ yarn run hugo new --kind security-advisory security/CVE-YYYY-NNNNN # replace YYYY-NNNNN with the CVE number

This will create a `content/security/CVE-YYYY-NNNNN.md` file which you need to edit to and fill in the required parameters.
The content of the created markdown file is added to the _Notes_ section.

Place the signed PGP advisory in plain text as `content/security/CVE-YYYY-NNNNN.txt.asc`.

Make sure that you set the `draft: false` property to have the page published.

#### Adding new release note

##### Release of Apache Camel (core)

Use the `release-note` archetype to create a new markdown content file in `content/releases`:

    $ yarn run hugo new --kind release-note releases/release-x.y.z.md # replace x.y.z with the release version

This will create a `content/release-x.y.z.md` file which you need to edit to and fill in the required parameters.
The content of the created markdown file is added to the _New and Noteworthy_ section.

Make sure that you set the `draft: false` property to have the page published.

##### Release announcement blog post

Use the `release-post` archetype to create the announcement in the blog:

    $ yarn run hugo new --kind release-post blog/YYYY/MM/RELEASE-x.y.z/index.md # replace YYYY/MM and x.y.z

Its title follows the pattern "Apache Camel x.y.z released". For a release of an LTS line (`kind: lts` in the release
note), make it "Apache Camel x.y.z (LTS) released". Fill in the number of new features and improvements and your name,
and set `draft: false`.

##### Camel CLI installers and release manifests

The web installers (`static/install.sh`, `static/install.ps1`) and `camel self-update` read the release manifests in
`static/camel-cli/releases`:

- `X.Y.Z.properties`: one per release, with the SHA-256 of the `camel-launcher` archives. Never changed once written.
- `latest.properties`: the newest release.
- `X.Y.properties`: the newest patch of the `X.Y` release line.
- `lts.properties`: the newest release of the newest LTS line.

After each Camel release, once the `camel-launcher-<version>-bin` archives are on Maven Central:

1. Publish the release note first (see above): it must exist with `draft: false`, and have `kind: lts` for a release
   of an LTS line. The manifest script refuses a release without a published release note, and `kind: lts` decides
   whether `lts.properties` moves.
2. Run the script (it needs `curl` and JDK 21+):

       $ ./update-camel-cli-manifest.sh x.y.z            # a patch of an older line, such as an LTS patch
       $ ./update-camel-cli-manifest.sh x.y.z --latest   # the newest release

   It copies the installers and `scripts/WebsiteManifestGenerator.java` from apache/camel `main`, writes
   `x.y.z.properties` and `static/install.sha256`, and moves `x.y.properties` and, for an LTS release,
   `lts.properties`. With `--latest` it also moves `latest.properties`; without it, a release that would be the newest
   is rejected before anything is written. The aliases only move forward, so a patch of an older line leaves
   `latest.properties` and a newer LTS line alone.
3. Commit the changed files under `static/` and `scripts/WebsiteManifestGenerator.java`, and open a pull request.

The `camel-cli-manifests` check in CI runs `scripts/camel-cli-aliases.sh check`, which fails when an alias does not
match the release manifests. `scripts/camel-cli-aliases.sh rebuild` regenerates all the aliases, for example after a
release note changed `kind`. See the comments at the top of both scripts for the details.

##### Sub-project release

Use the `release-{category}` archetype to create a new markdown content file in `content/releases/{category}-{version with underscores}/index.md`.

For `{category}` you can use: `k` `k-runtime`, `karaf`, `ckc`, or `q`.

For example, to create Camel Kafka Connector release note:

    $ yarn run hugo new --kind release-ckc releases/ckc/release-x.y.z.md # replace x.y.z with the release version (use underscores)

This will create a `content/releases/ckc/release-x.y.z.md` file which you need to edit to and fill in the required parameters.
The content of the created markdown file is added to the _New and Noteworthy_ section.

Make sure that you set the `draft: false` property to have the page published.

#### Layout and templates

Layout related changes go into [layout](layout) directory where you will find HTML templates that define the common layout
of the different page categories including footer and header templates.

### Changes in Antora UI theme

The Antora UI theme basically defines the look and feel of the website. You can find the theme sources within this
repository in [antora-ui-camel](antora-ui-camel).

You need to rebuild the Antora UI theme in order to see your changes reflected locally.

### Changes for Antora generated content

Edits to individual pages can generally be made from the "edit this page" link at the top left of each antora-generated page.
However, this will not yet work for Camel component documentation pages.

For more extensive changes, use of the Intellij Asciidoctor plugin is extremely convenient as it provides extensive syntax checking and understands a great deal of Antora-specific asciidoc syntax such as xrefs.
The plugin works with all Intellij editors including the free IDEA CE.

Consult the [Antora documentation](https://docs.antora.org/) and [Asciidoctor documentation](https://docs.asciidoctor.org/home/) for complete information on Antora and AsciidDoc/Asciidoctor.

The Apache Camel website includes documentation sources from other github repositories. Content sources are defined in
[antora-playbook.yml](antora-playbook-snippets/antora-playbook.yml).

Your changes in these repositories will automatically be included in the website after a site rebuild.

#### Links between pages in Antora content

Links to other pages in Antora content are defined using the xref: inline macro.
This takes the form xref:<page id><optional #fragment>[<link text>].
The default link text for non-fragment links is the target page title.

Antora documentation for page ids is [here](https://docs.antora.org/antora/3.0/page/page-id/).
A small project showing the effect of all possible forms of page id is [here](https://gitlab.com/djencks/simple-examples/-/tree/master/multiple-components/xrefs).

The first step is to determine the component, version, and module of both the source and target pages.

To determine the component name and version of a page, look in the antora.yml file next to the "modules" folder the page source is in.
The "module" is the folder name under "modules".
The "default" module is "ROOT": leaving out the module name will always take you to the ROOT module.

Several repositories and start paths in a repository can contribute to the same component/version.
For instance, in the main camel repository, the "components" component has sources under docs/components (dataformats, languages, other, and ROOT (components) modules) and core/camel-core-engine/src/main/docs (eips module).
The easiest way to determine the current set of components and their versions is to consult the website and look in the "drawer" at the bottom left, showing the current component/version.
When opened it lists the components and for each component the versions.
The main camel repository contains both the "components" and "user manual" Antora components.
Other components are in the obvious repository.

- To link to another page in the same component/version/module use the absolute path from "pages": xref:path/to/page.adoc[].
  For instance, a link from one camel component to another would be xref:jms-component.adoc[].
  A link from any camel-quarkus page to a camel-quarkus extension would be xref:reference/extensions/jms.adoc[].
- To link to a page in another module in the same component/version use the module name and absolute path from "pages": xref:module:path/to/page.adoc[].
For instance, a link from a dataformat to a language would be xref:languages:jsonpath-language.adoc[].
  A link from a dataformat to an eip would be xref:eips:aggregate-eip.adoc[].

Xref links that do not specify the component or version stay within the same component/version.
If only the (Antora) component is specified, the link will be to the "latest" version of the component.
This is most likely what you want.

- For instance, a link from camel-quarkus to the latest version of a component would be xref:components::jms-component.adoc[].
- A link from a component, eip, or other "components" module to the user manual would be xref:manual::architecture.adoc[].
- A link from a component, eip, etc, or the user manual to a camel-quarkus extension would be xref:camel-quarkus::reference/extensions/jms.adoc[].
- Note that specifying the same component as the source page will link to the latest version of the target page: e.g. xref:camel-quarkus::reference/extensions/jms.adoc[] from a version 2.0.0 camel-quarkus page will link to the latest jms.adoc version, not the 2.0.0 version.

If you need to link to a specific non-latest version of a page, specify the version in the xref.
- A link from anywhere to a camel-quarkus 2.0.0 page would be xref:2.0.0@camel-quarkus::reference/extensions/jms.adoc[].

## Build with Yarn in Docker

To avoid having to install everything on your local machine or if you are a Mac or Windows user, you still have the possibility to launch the `yarn` commands directly inside a Docker container in which all the required tools have been preinstalled.

Assuming that Docker is properly installed on your local machine and the Docker daemon is started, all you need to do is to call the script `yarn-in-docker.sh` or `yarn-in-docker.bat` with the arguments that you would like to pass to the `yarn` command.

For example to launch `yarn` with `build-all` as argument inside a Docker container, the corresponding command is then:

    $ ./yarn-in-docker.sh build-all

Equivalent for Windows

    > yarn-in-docker.bat build-all

Note - The environment variables `GITHUB_TOKEN` and `CAMEL_ENV` locally set are automatically propagated to the Docker container.

## Build with Maven

The project provides a simple way to build the website sources locally using the build tool [Maven](https://maven.apache.org/).

The Maven build automatically downloads the tool binaries such as `node` and `yarn` for you. You do not need to install
those tools on your host then. The binaries are added to the local project sources only and generate the website content.

As the Maven build uses pinned versions of `node` and `yarn` that are tested to build the website you most likely avoid
build errors due to incompatible versions of `Node.js` tooling installed on your machine.

### Preparing Maven

This project includes Maven Wrapper, so you don't need to install Maven manually. Just use `./mvnw` (or `mvnw.cmd` on Windows) instead of `mvn`. The wrapper automatically downloads the correct Maven version (3.9.6) on first run.

If you prefer using your own Maven installation:

    $ mvn --version

Please install Maven using your favorite package manager (like [Homebrew](https://brew.sh/)) or from
official [Maven binaries](https://maven.apache.org/install.html)

### Building from scratch

When building everything from scratch the build executes following steps:

- Download `yarn` and `Node.js` binaries to the local project
- Load required libraries to the local project using `yarn`
- Build the Antora Camel UI theme ([antora-ui-camel](antora-ui-camel))
- Fetch the doc sources from [Camel](https://github.com/apache/camel)
  and [Camel K](https://github.com/apache/camel-k) github reporsitories
- Build the website content using Hugo

You can do all of this with one single command:

    $ ./mvnw package

Or on Windows:

    > mvnw.cmd package

The whole process takes up to five minutes (time to grab some coffee!)

When the build is finished you should see the generated website in the `public` directory.

### Rebuild website

When rebuilding the website you can optimize the build process as some of the steps are only required for a fresh
build from scratch. You can skip the ui theme rendering (unless you have changes in the theme itself).

    $ ./mvnw package -Dskip.theme

This should save you some minutes in the build process. You can find the updated website content in the `public` directory.

### Clean build

When rebuilding the website the process uses some cached content (e.g. the fetched doc sources for
[Camel](https://github.com/apache/camel) and [Camel K](https://github.com/apache/camel-k) or the Antora ui theme).
If you want to start from scratch for some reason you can simply add the `clean` operation to the build which removes
all generated sources in the project first.

    $ ./mvnw clean package

Of course this then takes some more time than an optimized rebuild (time to grab another coffee!).

## Generating Offline Documentation Bundles

After a Camel release, maintainers can generate a versioned offline documentation bundle
and publish it as a GitHub Release asset. This is useful for AI coding agents or
environments with restricted internet access.

The workflow is defined in [`.github/workflows/offline-bundle.yml`](.github/workflows/offline-bundle.yml).

### Triggering the workflow

1. Go to **Actions** in this repository
2. Select **"Generate Offline Documentation Bundle"** in the left sidebar
3. Click **"Run workflow"**
4. Enter the Camel version to bundle (e.g. `4.18`) — use the major.minor version only, no patch, no `v` prefix
5. Click **"Run workflow"**

Or trigger it from the command line using the [GitHub CLI](https://cli.github.com/):

    $ gh workflow run offline-bundle.yml -f camel_version=4.18

### What the workflow does

1. Checks out the repository and builds the full website (`yarn build`)
2. Runs `scripts/generate-offline-bundle.js` which:
   - Collects version-specific `.md` files from `public/components/<version>.x/`, and the unversioned ones from `public/manual/`, the "Start here" website pages (`what-is-apache-camel`, `when-to-use`, `trust`, `camel-dna`), `public/community/` and every blog post under `public/blog/`
   - Fetches the Camel Catalog (JSON metadata for all connectors, data formats, languages, and EIPs) from the `camel-<version>.x` branch in [`apache/camel`](https://github.com/apache/camel) via the GitHub API
   - Fetches the YAML DSL canonical JSON Schema
   - Includes `llms.txt`, `llms-full.txt` and the guides under `llms/` if present
   - Zips everything into `camel-docs-<version>.zip`
3. Creates (or replaces) a GitHub Release tagged `docs-<version>` with the zip as an asset

### Output

The bundle is published at:

    https://github.com/apache/camel-website/releases/tag/docs-<version>

For example, the 4.18 bundle would be at `https://github.com/apache/camel-website/releases/tag/docs-4.18`.

### When to run

Trigger this after each Camel release. For example, when Camel `4.18.1` ships, run the workflow
with version `4.18` to update the `docs-4.18` bundle with the latest documentation.

The bundle list in [`/llms.txt`](https://camel.apache.org/llms.txt) is not maintained by hand:
`gulp/helpers/llms-txt.js` fills the `<!-- offline-bundles -->` placeholder in
`llms-txt-template.md` with one link per versioned directory under `public/components/`, that is
per branch listed for the component docs in `antora-playbook-production.yml`. So when a new LTS
branch is added to the playbook, run this workflow for that version too, otherwise `llms.txt`
links to a bundle that does not exist yet. There is no bundle for `next`.

`llms.txt` is an index, kept short on purpose (a test fails above 24 KB). The detailed guidance
for AI tools lives in topic guides, `llms-txt-guides/<name>.md`, which the build publishes at
`/llms/<name>.md`. `/llms-full.txt` joins the index and every guide into one file. To add a guide,
add its file, add its name to `GUIDES` in `gulp/helpers/llms-txt.js` (the order of `llms-full.txt`)
and link it from the Guides section of `llms-txt-template.md`. Guides link to each other by full
URL, not by `#anchor`: an anchor does not reach another file.

The other facts in `llms.txt` that change with each release are generated too:

- `<!-- current-versions -->` becomes the latest release, the supported LTS lines (with their end of
  life, Java and Spring Boot versions) and what `next` is, read from the Apache Camel release notes
  in `content/releases/`. Set `springBoot` (major.minor) in the front matter of a new release note:
  `llms.txt` takes it from the newest release of each line that has one.
- `<!-- version:latest -->` and `<!-- version:lts -->`, in the index and in the guides, become the
  latest release and the newest LTS release, so dependency snippets always name a current version. The upcoming LTS release comes from `next_lts` in
  `data/release-categories.yaml`: update it when that LTS is released (until then the build logs a
  warning and leaves the sentence out).
- `<!-- stat:<key> -->`, in the index and in the guides, becomes the figure with that key in `data/home.yaml` (`commits`,
  `contributors`, `components`, `releases`, and `users`), the same figures the home page shows.

The same versions are published as JSON at `/download/versions.json`, written by the same code, so
the two cannot disagree.

The YAML DSL JSON Schemas of each release are committed in `static/schema/yaml-dsl/`, next to the
XML Schemas, as `camelYamlDsl-<version>.json` and `camelYamlDsl-canonical-<version>.json`, for every
release since 4.18.0 (the canonical schema exists since 4.21.0). Like the XSDs they are added by `etc/scripts/release-website.sh` of
apache/camel, which takes them from the `camel-yaml-dsl` jar of the release, and they are never
removed, so a URL with a version keeps working. `gulp/helpers/yaml-schema.js` links the schemas of
the latest release and of the newest release of each LTS line, and those of `main` on GitHub for
`next`. When a release's schemas are not committed yet, the build warns and links GitHub at the
release tag, and the test `the schemas of the current releases are committed` fails. In the index
and in the guides:

- `<!-- schema:canonical -->` and `<!-- schema:classic -->` become the URL of that schema of the
  latest release.
- `<!-- yaml-schemas -->` becomes the list of every published schema, one line per version.

`versions.json` lists them too, as `yamlSchema` of each release.

The home, download, security, AI and Why Camel pages have a Markdown copy too: `/index.md`,
`/download/index.md`, `/security/index.md`, `/ai/index.md` and `/why-camel/index.md`. The gulp task only converts pages with an `article.doc`, so these are a
Hugo output format (`markdown` in `config.toml`, opted in by `outputs` in the page's `_index.md`)
rendered by `layouts/index.markdown.md` and the `list.markdown.md` in `layouts/download`,
`layouts/security`, `layouts/ai` and `layouts/why-camel`, from the same data as the HTML page (`data/home.yaml`, the
download partials, the advisory front matter and `security/advisory-data.html`). Their links are
absolute; `partials/markdown-url.html` turns a docs link into its `.md` copy, and the gulp task
appends `index.md` to a directory link where that page has a Markdown copy, as it does in the pages
it converts. An agent that asks for the home page with `Accept: text/markdown` still gets `llms.txt`.

Every Markdown copy has a line below its title that leads to `llms.txt`, because an agent often opens
a page from a search result. The last step of the gulp task adds it (`gulp/helpers/llms-links.js`).
`yarn check:llms`, part of `yarn checks`, fails when `llms.txt` or a topic guide links to a page of
this site that was not built.

The download copy lists the same releases and links as the HTML page: both use the partials in
`layouts/partials/download/` (`versions.html`, `artifacts.html` and `note.html`). The home page takes its latest and LTS version
(the `{latest}` and `{lts}` in `hero.eyebrow` of `data/home.yaml`) and its `SoftwareApplication`
JSON-LD from them as well, through `download/current.html`.

## Site search

The search box runs on our own index, built with the site: there is no external search
service, and every query stays on camel.apache.org. The gulp `search-index` task
(`gulp/helpers/search-index.js`, `yarn build:search`) writes it under `public/search/`, after the
`sitemap` task. The search in the browser is `antora-ui-camel/src/js/08-search.js`, which is also
the tokenizer the build uses, so the index and the queries split words the same way.

### What is indexed

- The pages the filtered sitemaps list (see Sitemaps below): the docs pages whose canonical is the
  page itself, and the website pages. A page with a `noindex` robots meta is left out, and so are
  the release notes under `/releases/`, list pages, and the blog posts that only announce a
  release ("Apache Camel 4.22.0 (LTS) released", "Camel K 2.12.0"). A release post with its own
  content, such as "Kaoto v2.3 release", is kept. The "What's New" posts and every other post
  are indexed.
- The docs of Camel K, Camel Kafka Connector, Camel Karaf and Camel Kit are left out
  (`MINOR_PROJECTS`); the projects page finds them by name. The Camel Quarkus extension and Camel
  Spring Boot starter pages are left out too, unless they have a section of their own (usage,
  native mode, limitations), and then only those sections count, not the title or description:
  the docs of a component are on its core component page. The guides of
  Camel Quarkus, Camel Spring Boot and the Kamelets are indexed.
- Of each page: its title, its headings and its meta description. Page bodies are not indexed.
- The names a page is known by put it first when a query is exactly that name, strongest first
  (`NAME_WEIGHTS`):
  - **aliases**: the go-to page for a topic, so `variables` finds the Variables page of the user
    manual before the Variable language. They come from the `SYNONYMS` table, and from the
    `:keywords:` attribute in the AsciiDoc header of a docs page (comma separated), which Antora
    writes to `<meta name="keywords">`. The keywords of the website pages built by Hugo are for
    search engines and are not aliases.
  - **catalog names** (components, EIPs, languages, data formats, Kamelets, from their URLs), so
    `kafka` finds the Kafka component first.
  - **exact titles** of up to four words, so `routes` finds the page titled Routes before
    RoutePolicy. When pages share a title, it names the one that counts most (`PRIORS`), or none
    on a tie. Blog posts, advisories, and Quarkus extension and Spring Boot starter pages have no
    title name.
- A name is matched as written, lowercased and with punctuation as a space: `aws2-s3` and
  `aws2 s3` are the same name, but stop words, one-letter words and plurals are kept (`to`,
  `camel k`, `setHeaders`). An alias that should also match its singular or plural lists both
  (`variables`, `variable`).
- A blog post's `keywords` count too, at a lower weight, as words but not as names.

The relevance scores (BM25) are computed at build time. Pages of some kinds rank lower on an
equal match (`PRIORS`): upgrade guides, the Kamelets and the blog rank below the core docs, and
Camel Quarkus and Camel Spring Boot rank further below.

### Docs versions

The main index has one copy of each docs page: the canonical one, in the newest docs version
(4.22.x), or in `next` for a page that exists only there. A version picker in the search dialog
searches another docs version instead:

- **The versions offered**: the newest docs version, `next`, and the other LTS lines with docs that
  are still supported, from the Camel release notes, as `/download/versions.json` has them
  (`readCurrentVersions` in `gulp/helpers/llms-txt.js`). A line leaves the picker when its `eol`
  date is past, or when it is no longer one of the `last` LTS lines in
  `data/release-categories.yaml`, without a change here. The picker shows the names Antora gives
  the versions (`4.18.x (LTS)`, `Next (Pre-release)`).
- **The default**: on a page of a docs version (`/components/4.18.x/...`,
  `/camel-spring-boot/4.18.x/...`, `/camel-quarkus/3.33.x/...`), the search covers that version;
  everywhere else the newest. The choice is not remembered across pages and visits, so a forgotten
  old version cannot hide the newer docs.
- **One choice for every docs component**: Camel Spring Boot and the Kamelets have the Camel version
  names; a Camel Quarkus version goes with the Camel version its extension pages link to (3.33.x
  links to the components in 4.18.x). Of several Quarkus versions with the same Camel version, the
  newest is indexed.
- **The files**: the main index under `search/` stays the index of the newest version. Each other
  version has `search/v/<line>/` with its own docs pages only (components, EIPs, languages, data
  formats, and the Spring Boot, Quarkus and Kamelets pages), and `search/shared/` holds the pages
  without a version (the manual, the blog, the website). The browser loads the shards of both and
  merges the postings. A version index is scored over its pages and the shared pages together, so
  their scores compare; the shared index is scored over the pages of the main index.
  `search/versions.json` lists the versions, the indexes of each, and the version of each docs
  directory.

### The files

- `search/meta.json`: the shard names, and the names of the pages (aliases, catalog names, titles)
  for name boosts and typo tolerance; loaded once per visit, about 25 KB gzipped
- `search/t/<prefix>.json`: the terms that start with a prefix, each with its best pages; a shard
  over 24 KB is split by one more character, up to 16
- `search/p/<id>.json`: what a result shows: URL, title, description, breadcrumb and the headings
  it can link to; the id is the first 60 bits of the SHA-1 of the URL

The search files are about 10 MiB in all: 3.8 MiB for the main index, 1.7 MiB for `shared/`, and
about 2 MiB for each other version.

A query downloads about 10 KB gzipped. Two builds of the same site give the same files, and scores
are stored rounded, so a deploy only rewrites the files whose pages changed (and some shards when
pages are added).

### Tuning the results

To make a page the first result for a word, give it an alias: add `:keywords: variables` to the
header of its AsciiDoc page in the docs repository, or an entry to `SYNONYMS`. Change the weights,
priors or synonyms in `gulp/helpers/search-index.js`, or the query side in
`08-search.js`, and check the result with `node --test test/search-index-test.js`. To see the
results for a real site, run `generateSearchIndex(dir)` from `search-index.js` over a built site
(or a checkout of `camel-website-pub`), and query it with `createSearch` from `08-search.js`, giving
it a loader that reads the files.

### Sitemaps

`sitemap.xml` is an index of the sitemaps Antora writes per docs component (`sitemap-components.xml`,
`sitemap-camel-quarkus.xml`, ...) and of Hugo's `sitemap-website.xml` (the gulp `sitemap` task adds it).

Antora lists every page of every docs version, with the build time as `lastmod`. The `sitemap` task
(`gulp/helpers/sitemap.js`) keeps only the entries a search engine should index: a page whose
`<link rel="canonical">` is the page itself, or that has none (Antora gives none to a page that exists
only in `next`). The same page in another version, whose canonical points at the latest version, is
left out, and so is `lastmod`, since it says nothing about when a page changed. This about halves the
sitemaps, to one URL per page. The task runs before `build:markdown`, which converts the sitemaps to
Markdown (`sitemap-*.md`).

### Redirects of docs versions

Antora writes a `latest` redirect per docs component (`Redirect 302 /components/latest /components/4.22.x`)
into `documentation/.htaccess`, and the gulp `htaccess` task (`versionlessRedirects` in `gulpfile.js`)
adds rules next to each: a URL without a version goes to the latest version, and for `components`,
`camel-spring-boot` and `camel-quarkus` a version the build no longer publishes, a release line that
reached end of life, goes permanently (301) to the same page under `latest`
(`gulp/helpers/eol-redirects.js`):

```
/components/3.20.x/kafka-component.html
  → 301 /components/latest/kafka-component.html
  → 302 /components/4.22.x/kafka-component.html
```

The published versions are read from the Antora output, so when an LTS line is removed from the
playbook its URLs start redirecting with no hand edits. A page that no longer exists in the latest
version still ends in a 404.

# Checks, publishing the website

The content of the website, as built by the [Camel.website](https://ci-builds.apache.org/job/Camel/job/Camel.website/job/main/)
job, is served from the [asf-site](https://github.com/apache/camel-website/tree/asf-site) branch and served by [ASF
Infrastructure team](https://infra.apache.org/project-site.html).

For the site to be published a number of checks need to pass, these include two levels of link checking:
[Antora xref](https://gitlab.com/antora/xref-validator) and [HTML link checker](https://github.com/deadlinks/cargo-deadlinks);
[HTML validation](https://html-validate.org/). In local development those checks can be run with `yarn checks`,
to increase the local turnaround time some lengthy checks are not run unless `CAMEL_ENV=production` environment
variable is set. To run all checks use:

    $ CAMEL_ENV=production yarn checks

Publishing the website is done by [ASF Jenkins](https://ci-builds.apache.org/job/Camel/job/Camel.website/job/main/)
this includes running all the checks. It is common that a check might fail there that hasn't failed when the
change was made, this could be for any number of reasons, but most commonly there was a change in one of
the subproject's documentation, and most common issue is an introduction of a broken or absolute link towards
`camel.apache.org` domnain.

The configuration of the HTML validation rules is in `.htmlvalidate.json`, with exclusions of checks listed in
`.htmlvalidateignore` file, custom rules are in `rules.js` for mandating relative links to camel.apache.org domain,
JSON-LD schema validation, and mandating that the HTML title be set.

## Pull request previews are powered by Netlify

This website is hosted by Apache Software foundation. Pull request previews and checks are powered by Netlify.

![](https://www.netlify.com/img/global/badges/netlify-light.svg "Deploys by Netlify")
