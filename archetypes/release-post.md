{{- $version := replaceRE `.*RELEASE-([^/]+)/?$` "$1" (strings.TrimSuffix "/" .File.Dir) -}}
---
# For an LTS release, write the title as "Apache Camel x.y.z (LTS) released",
# matching kind: lts in the release note.
title: "Apache Camel {{ $version }} released"
date: {{ dateFormat "2006-01-02" .Date }}
draft: true
authors: []
categories: ["Releases"]
keywords: ["apache camel", "release", "{{ $version }}", "integration framework"]
preview: "The Camel community announces the immediate availability of the new Camel {{ $version }} release"
---

The Camel community announces the immediate availability of the Camel {{ $version }} release with N new features and improvements.

The artifacts are published and ready for you to download from the Central Maven repository. For more details please take a look at the [release notes](/releases/release-{{ $version }}/).

Many thanks to all who made this release possible.

On behalf of the Camel PMC,  
Your Name
