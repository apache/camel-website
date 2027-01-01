{{- /*
  The Markdown copy of the "Camel and AI" page, for AI tools: ai/index.md.
  The gulp generate-markdown task converts content pages from their HTML, but
  not list pages like this one, so it is rendered here from the same front
  matter as layouts/ai/list.html. The diagram is left out: it shows the two
  groups below as a picture.
*/ -}}
{{- $site := strings.TrimSuffix "/" site.BaseURL -}}
# {{ .Title }}

{{ .Params.lead }}

{{ trim .RenderShortcodes "\n" | htmlUnescape | replaceRE `\]\(/` (printf "](%s/" $site) }}
{{ range slice .Params.build .Params.agents }}
## {{ .title }}

{{ .lead }}
{{ range .cards }}
- **{{ .title }}**{{ with .status }} ({{ . }}){{ end }}: {{ .body }} [{{ .link }}]({{ partial "markdown-url.html" .url }})
{{- end }}
{{ end }}
