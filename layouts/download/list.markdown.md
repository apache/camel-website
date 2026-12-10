{{- /*
  The Markdown copy of the /download/ page, for AI tools: download/index.md.
  The gulp generate-markdown task converts content pages from their HTML, but
  not list pages like this one, so it is rendered here from the same data as
  layouts/download/list.html. The links are absolute, as in llms.txt.
*/ -}}
{{- $site := strings.TrimSuffix "/" site.BaseURL -}}
# {{ .Title }}

{{ trim .RawContent "\n" | replaceRE `\]\(/` (printf "](%s/" $site) }}

## Install the Camel CLI

The Camel CLI is the fastest way to try Camel, build a prototype or let an AI agent help you. Install it with one command, without a package manager:

```sh
{{ .Params.cli_command }}
```

On Windows: `irm https://camel.apache.org/install.ps1 | iex`. See the [installation guide]({{ $site }}/download/camel-cli-launcher/).

## Current versions as JSON

[{{ $site }}/download/versions.json]({{ $site }}/download/versions.json) lists the latest Apache Camel release and the supported LTS releases, with their end of life, Java and Spring Boot versions, and the next releases.

## Supported releases
{{ range sort (index hugo.Data "release-categories") "order" }}
{{- if ne .supported false }}
{{- $category := . }}
{{- $category_releases := where (where site.Pages "Section" "releases") ".Params.category" $category.id }}
### {{ $category.name }}
{{ range partial "download/versions.html" (dict "Category" $category "Pages" site.Pages) }}
{{- range $kind, $v := . }}
{{- $release_note := index (where $category_releases ".Params.version" $v) 0 }}
{{- $note := partial "download/note.html" $release_note }}
- **{{ $category.name }} {{ $v }}** ({{ $kind }}, released {{ $release_note.Date.Format "Jan 2006" }}){{ with $note }}. {{ . }}{{ end }}. [Release notes]({{ $release_note.Permalink }}index.md)
{{- range partial "download/artifacts.html" (dict "Category" $category "Release" $release_note "Version" $v) }}
  - [{{ .label }}]({{ if hasPrefix .url "/" }}{{ $site }}{{ end }}{{ .url }}){{ with .signature }} ([signature]({{ . }}){{ end }}{{ with .checksum }}, [checksum]({{ . }})){{ end }}
{{- end }}
{{ end }}
{{- end }}
{{- end }}
{{- end }}
## SBOMs

{{ .Params.sbom_card_body | replaceRE `\]\(/` (printf "](%s/" $site) }}

## Verify your download

{{ .Params.verify_card_body }}
