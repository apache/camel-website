# Feature icons

The icons of the Top 50 features page (`/features/`, `layouts/features/list.html`), one SVG per
icon name used in `data/features.yaml`.

They are [Material Symbols](https://fonts.google.com/icons) (rounded, weight 400) by Google,
licensed under the Apache License 2.0, taken from the
[`@material-symbols/svg-400`](https://www.npmjs.com/package/@material-symbols/svg-400) package.
The site's other UI icons (`antora-ui-camel/src/img/`) come from the same family.

The page inlines them, so they take the text color. Each file is the package's
`rounded/<name>.svg` with the `<svg>` tag replaced by:

```html
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true" focusable="false">
```

To add one, find its name on fonts.google.com/icons, copy that file here the same way, and use the
name as `icon:` in `data/features.yaml`. A name with no file here fails the build.
