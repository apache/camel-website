{{- /*
  The Markdown copy of the /security/ page, for AI tools: security/index.md.
  The gulp generate-markdown task converts content pages from their HTML, but
  not list pages like this one, so it is rendered here from the same front
  matter and advisory data as layouts/security/list.html. Every advisory links
  its own Markdown copy and its PGP-signed text.
*/ -}}
{{- $site := strings.TrimSuffix "/" site.BaseURL -}}
{{- $abs := printf "](%s/" $site -}}
{{- $projects := dict "camel" "Apache Camel" "camel-k" "Camel K" "camel-quarkus" "Camel Quarkus" "karavan" "Karavan" -}}
{{- $supported := partial "security/supported-releases.html" . -}}
# {{ .Title }}

{{ .Params.lead }}

## {{ .Params.read_first.title }}

{{ trim .Params.read_first.body "\n" | replaceRE `\]\(/` $abs | replaceRE `(\]\(https://camel\.apache\.org/[^)\s]*?)\.html\)` "$1.md)" }}

## {{ .Params.reporting.title }}

{{ trim .Params.reporting.body "\n" }}

Report to the [{{ .Params.reporting.cta_label }}]({{ .Params.reporting.cta_url }}).

## {{ .Params.sbom.title }}

{{ trim .Params.sbom.body "\n" | replaceRE `\]\(/` $abs | replaceRE `(\]\(https://camel\.apache\.org/[^)\s]*?)\.html\)` "$1.md)" }}

## {{ .Params.policy_enforcement.title }}

{{ trim .Params.policy_enforcement.body "\n" | replaceRE `\]\(/` $abs | replaceRE `(\]\(https://camel\.apache\.org/[^)\s]*?)\.html\)` "$1.md)" }}

## Security advisories
{{/* the filters the intro mentions are on the HTML page only */}}
{{ with .Params.advisories_intro }}{{ trim . "\n" | replaceRE `\s*Use the filters[^.]*\.` "" | replaceRE `rely on the filter\b` "rely on the published ranges" }}{{ end }}

Security fixes ship in the supported Apache Camel releases:
{{- range $i, $r := $supported }}{{ if $i }},{{ end }} {{ $r.version }}{{ if $r.lts }} ({{ $r.line }} LTS, supported until {{ dateFormat "January 2006" (time $r.eol) }}){{ else }} (latest){{ end }}{{ end }}. See [Downloads]({{ $site }}/download/index.md) for every supported release line, including the Camel subprojects, and [versions.json]({{ $site }}/download/versions.json) for the same as JSON.
{{- $posts := where (where site.RegularPages "Section" "blog") "File.Dir" "like" `camel-security-advisories-` }}
{{- with $posts }}

Batch announcements:
{{- range $i, $p := .ByDate.Reverse }}{{ if $i }},{{ end }} [{{ $p.Title }}]({{ $p.Permalink }}index.md){{ end }}.
{{- end }}

Newest first. Each advisory gives its CVE (a link to the advisory in Markdown), its PGP-signed text, the date it was published, the project when it is not Apache Camel, its severity and summary, the affected and fixed versions as published, and the components it concerns.
{{ range .Pages.GroupByDate "2006" "desc" }}
### Published in {{ .Key }}
{{ range .Pages }}
{{- $d := partial "security/advisory-data.html" . }}
{{- $base := strings.TrimSuffix ".html" .RelPermalink }}
{{- $dot := `\.\s*$` }}
- **[{{ .Params.cve }}]({{ $site }}{{ $base }}.md)** ([signed text]({{ $site }}{{ $base }}.txt.asc)), published {{ .Date.Format "2006-01-02" }}{{ if ne $d.project "camel" }}, {{ index $projects $d.project | default $d.project }}{{ end }}, {{ .Params.severity | lower }}: {{ .Params.summary | replaceRE $dot "" }}. Affected: {{ .Params.affected | replaceRE $dot "" }}. Fixed: {{ .Params.fixed | replaceRE $dot "" }}.{{ with $d.components }} Components: {{ delimit . ", " }}.{{ end }}
{{- end }}
{{ end -}}
