{{- /*
  The Markdown copy of the home page, for AI tools: /index.md.
  The gulp generate-markdown task converts content pages from their HTML, but
  not the home page, so it is rendered here from the same data as
  layouts/index.html (data/home.yaml). The links are absolute, as in llms.txt,
  and point to the Markdown copy of a page where the site has one.
  An agent that asks for the home page with Accept: text/markdown gets llms.txt
  (static/.htaccess); this copy is what /index.md serves.
*/ -}}
{{- $site := strings.TrimSuffix "/" site.BaseURL -}}
{{- $home := hugo.Data.home -}}
{{- $current := partialCached "download/current.html" . -}}
{{- with $home.hero -}}
# {{ .title }}: {{ .category }}

{{ replace (replace .eyebrow "{latest}" $current.latest) "{lts}" $current.lts }}

{{ .lead }}

For AI tools, [llms.txt]({{ $site }}/llms.txt) is the index of the documentation and its Markdown copies, and [/download/versions.json]({{ $site }}/download/versions.json) lists the current releases.

- [{{ trim (replace .primary_cta.label "→" "") " " }}]({{ partial "markdown-url.html" .primary_cta.url }})
- [{{ .secondary_cta.label }}]({{ partial "markdown-url.html" .secondary_cta.url }})
{{- end }}
{{ with $home.get_started }}
## {{ .eyebrow }}
{{ range .items }}
### {{ .name }}

{{ .description }}
{{ if eq .kind "prompt" }}
Prompt:

> {{ replace (trim .code "\n") "\n" " " }}
{{ else if eq .kind "files" }}
{{- range .files }}
`{{ .name }}`:

```{{ .lang }}
{{ replace (trim .code "\n") "{latest}" $current.latest }}
```
{{ end }}{{ if .note }}
{{ .note }} `{{ .note_code }}`
{{ end }}{{ else }}
```sh
{{ trim .code "\n" }}
```
{{ with .output }}
It prints:

```text
{{ trim . "\n" }}
```
{{ end }}{{ if .note }}
{{ .note }} `{{ .note_code }}`
{{ end }}{{ end }}
[{{ with .link_label }}{{ . }}{{ else }}Start with {{ .name }}{{ end }}]({{ partial "markdown-url.html" .url }})
{{- with .new_project }}

[{{ .label }}]({{ .url }})
{{- end }}
{{ end }}
{{- end }}
{{- with $home.stats }}
## Project activity

{{ with .users }}- [{{ .num }} {{ .label }}]({{ partial "markdown-url.html" .url }}){{ end }}
{{- range .items }}{{ if ne .home false }}
- {{ .num }} {{ .label }}
{{- end }}{{ end }}
{{ end }}
{{- with $home.example }}
## {{ .heading }}

{{ .subhead }}
{{ range .tabs }}
### {{ .label }}

```{{ .id }}
{{ trim .code "\n" }}
```

Run it with `{{ .run }}`.
{{ end }}
{{- range .ctas }}
[{{ trim (replace .label "→" "") " " }}]({{ partial "markdown-url.html" .url }})
{{ end }}
{{- end }}
{{- with $home.ai }}
## {{ .heading }}

{{ .subhead }}
{{ range .columns }}
### {{ .title }} ({{ .tag }})

{{ .lead }}
{{ range .items }}
- [{{ .name }}]({{ partial "markdown-url.html" .url }}){{ with .status }} ({{ . }}){{ end }}{{ with .text }}: {{ . }}{{ end }}
{{- end }}
{{ end }}
[{{ trim (replace .cta.label "→" "") " " }}]({{ partial "markdown-url.html" .cta.url }})
{{ end }}
{{- with $home.features }}
## {{ .heading }}
{{ range .items }}
- **{{ .title }}** ({{ .tag }}): {{ .body }}{{ with .url }} [Read more]({{ partial "markdown-url.html" . }}){{ end }}
{{- end }}
{{ range .ctas }}
[{{ trim (replace .label "→" "") " " }}]({{ partial "markdown-url.html" .url }})
{{ end }}
{{- end }}
{{- with $home.tiles }}
## {{ .heading }}

{{ .subhead }}
{{ range .items }}
- [{{ .name }}]({{ partial "markdown-url.html" .url }}): {{ .description }}
{{- end }}
{{ with .more }}
{{ .label }} {{ range $i, $p := .items }}{{ if $i }}, {{ end }}[{{ $p.name }}]({{ partial "markdown-url.html" $p.url }}){{ end }}.
{{ end }}
[{{ trim (replace .cta.label "→" "") " " }}]({{ partial "markdown-url.html" .cta.url }})
{{ end }}
{{- with $home.news }}
## {{ .heading }}
{{/* the same posts as the home page: the newest three, with at most one release announcement */}}
{{- $news := slice }}
{{- $release := false }}
{{- range (where site.RegularPages "Section" "blog").ByDate.Reverse }}
  {{- if ge (len $news) 3 }}{{ break }}{{ end }}
  {{- $isRelease := in (default slice .Params.categories) "Releases" }}
  {{- if not (and $isRelease $release) }}
    {{- $news = $news | append . }}
    {{- if $isRelease }}{{ $release = true }}{{ end }}
  {{- end }}
{{- end }}
{{ range $news }}
- {{ .Date.Format "2 January 2006" }}: [{{ .Title }}]({{ .Permalink }}index.md)
{{- end }}

[{{ trim (replace .cta.label "→" "") " " }}]({{ partial "markdown-url.html" .cta.url }})
{{ end }}
{{- with $home.closing }}
## {{ .heading }}

{{ .body }}

- [{{ .primary_cta.label }}]({{ partial "markdown-url.html" .primary_cta.url }})
- [{{ .secondary_cta.label }}]({{ partial "markdown-url.html" .secondary_cta.url }})
{{ end }}
