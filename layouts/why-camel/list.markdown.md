{{- /*
  The Markdown copy of the "Why Camel" page, for AI tools: why-camel/index.md.
  The gulp generate-markdown task converts content pages from their HTML, but
  not list pages like this one, so it is rendered here from the same front
  matter as layouts/why-camel/list.html.
*/ -}}
# {{ .Title }}
{{ with .Params.answer }}
{{ . }}
{{ end }}
{{ .Params.lead }}
{{ range .Params.cards }}
- [{{ .title }}]({{ partial "markdown-url.html" .url }}): {{ .body }}
{{- end }}
