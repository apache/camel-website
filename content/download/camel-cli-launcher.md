---
title: "Install the Camel CLI Launcher"
---

The Camel CLI Launcher can be installed on a single machine without a package
manager. The installer scripts published on this site download the launcher
from Maven Central and verify it against a SHA-256 checksum published here
before running it. Installation is always per-user and never requires `sudo`
or elevation.

## Requirements

- A Java runtime discoverable on your system: Java 21 or newer for Camel 4.24 onwards, Java 17 or newer
  for older versions such as 4.22.x.
- `curl` (macOS and Linux) or PowerShell 5.1+ (Windows).

## Quick install

With no arguments the installer resolves and installs the latest published
release, currently {{< cli-version "latest" >}}. The latest release is not always an LTS release: to
install the current LTS release, {{< cli-version "lts" >}}, pass its exact version as shown below.

The installers published here accept an exact `X.Y.Z` version. The `--version LTS`
and `--version X.Y` selectors described in the
[Camel CLI manual](/manual/camel-jbang-launcher-install.html) are not available
in these installers yet.

### macOS and Linux

```bash
curl -fsSL https://camel.apache.org/install.sh | sh
```

### Windows (PowerShell)

```powershell
irm https://camel.apache.org/install.ps1 | iex
```

## Install a specific version, or inspect before running

If you prefer not to pipe a script straight into a shell, download it, read it,
then run it. The same approach lets you pin an exact `X.Y.Z` version.

### macOS and Linux

```bash
curl -fsSL https://camel.apache.org/install.sh -o install.sh
less install.sh
sh install.sh --version {{< cli-version "lts" >}}
```

### Windows (PowerShell)

```powershell
irm https://camel.apache.org/install.ps1 -OutFile install.ps1
notepad install.ps1
./install.ps1 -Version {{< cli-version "lts" >}}
```

## How the security works

The installer downloads the release archive from
[Maven Central](https://repo1.maven.org/maven2/org/apache/camel/camel-launcher/),
but verifies it against a SHA-256 checksum recorded in a manifest served from
`camel.apache.org`. The archive and the checksum come from two independent
hosts, so tampering would require compromising both at once. The installer also
rejects archives containing absolute paths, `../` traversal, escaping symlinks,
or more than one top-level directory, and runs the staged launcher once to
confirm a suitable Java runtime before activating it. If that check fails, any
previously installed version is left untouched.

The manifests live under `https://camel.apache.org/camel-cli/releases/`:

| Manifest | Selects |
| --- | --- |
| `X.Y.Z.properties` (e.g. `{{< cli-version "lts" >}}.properties`) | That exact release. It never changes once published. |
| `latest.properties` | The newest release. This is what the installer uses by default. |
| `lts.properties` | The newest LTS release. |
| `X.Y.properties` (e.g. `4.22.properties`) | The newest patch release of the `X.Y` line. |

`latest.properties`, `lts.properties` and `X.Y.properties` are copies of the
exact-version manifest they select, and only move forward to a newer version:
a patch on an older LTS line does not move `lts.properties` back.

The installers are maintained in the Apache Camel repository
([apache/camel#24682](https://github.com/apache/camel/pull/24682)).
