---
title: "Secure by default"
description: "How Apache Camel helps to protect your integration: messages from outside are data and never instructions, insecure settings stop the start in production, secrets come from a vault, policies decide who gets in, post-quantum cryptography, and an audit of your dependencies for known CVEs."
keywords:
- apache camel security
- secure by default
- integration security
- secrets management
- vault
- authorization
- post-quantum cryptography
- PQC
- CVE audit
- SBOM
- security policy
- insecure configuration
- AI agent security
---

AI finds weaknesses in software faster than anybody could before, and attackers use it too. An
integration is worth a close look: it has the passwords to all your systems, and it takes in messages
from outside.

So security cannot be something you add at the end. Here is what Camel does for you from the start,
and what you can check yourself.

## A message is data, never an instruction

A message can come from anybody, so Camel does not let it decide what your route does:

- **It does not steer the route.** Headers that control Camel, such as which method to call or which
  file to write, are filtered out when a message comes in from outside.
- **It does not become code.** What is in a message is not evaluated as an expression, and not turned
  into any Java class it asks for.
- **It does not fetch anything.** Camel does not follow references in an XML document to files or
  other servers.

An option that relaxes this is off until you turn it on. This is a promise you can hold us to: the
[Security Model](/manual/security-model.html) says exactly what Camel protects, what is up to you, and
that we fix and publish it as a vulnerability when a component breaks it.

## Insecure settings do not get to production

A certificate check that was turned off for a test. A password in a properties file. Camel checks the
configuration when it starts, and with the `prod` profile it refuses to run:

```shell
$ camel run * --profile=prod

ERROR: Security policy violations detected (policy=fail):
 - [insecure:ssl] Insecure configuration detected [camel.ssl.trustAllCertificates]
 - [secret] Secret property is configured with plain-text value [camel.component.kafka.saslPassword]
```

Without the profile you get a warning. This is the [Camel profile](/manual/profiles.html), and the
profiles of Spring Boot and Quarkus do not turn it on. So export your project with
`camel export --profile=prod`, or set `CAMEL_MAIN_PROFILE=prod` where it runs.

The [security policy](/manual/security-policy.html) is part of
Camel, on Spring Boot too, and you choose what is a warning and what stops the start. It checks the
configuration, and not the options in the endpoint URIs of your routes, so review those yourself.

## Know what you run

Most of what runs in an application was written by somebody else. Ask Camel which of it has a known
vulnerability, and which version fixes it:

```shell
$ camel dependency audit

SEVERITY  SCORE  CVE             ARTIFACT                               FIX
CRITICAL    9.8  CVE-2022-42889  org.apache.commons:commons-text:1.9    1.10.0
MEDIUM      6.5  CVE-2025-48924  org.apache.commons:commons-lang3:3.11  3.18.0
```

It looks at all your dependencies, and what they bring in, and it fails a CI build when it finds
something. [Dependency audit](/manual/camel-jbang-projects.html#_checking_dependencies_for_known_vulnerabilities)

Need the full list, for a customer or for the EU Cyber Resilience Act? `camel sbom` writes one for your
application, and every Camel release comes with its own, signed. [SBOM](/manual/sbom.html)

Your AI assistant can do these checks as well, with the [Camel MCP server](/manual/camel-jbang-mcp.html).

## Secrets stay in the vault

Refer to a secret where you need its value, and it is never in your files:

```properties
camel.component.kafka.saslPassword={{aws:kafka-login#password}}
```

Camel reads from [the vault you have](/manual/security.html#_configuration_security_using_vaults): AWS,
Azure, Google, HashiCorp, IBM, CyberArk or Kubernetes. When a secret changes, Camel can pick up the
new one. Camel masks passwords and tokens in the configuration it logs.

## You decide who gets in

Put a policy around a route, or around the part that matters. A caller who is not allowed never
reaches the steps inside:

```java
from("platform-http:/orders")
    .policy("opaPolicy")
        .to("direct:handleOrder")
    .end();
```

[Access control](/manual/security.html#_route_security) works with what you use already: Keycloak,
Open Policy Agent, OpenFGA, Cedar, Spring Security, Shiro or SPIFFE.

The same goes for **AI agents**. A model can be talked into the wrong call, so Camel checks each tool
call outside the model: who is calling, and may they do this. See
[Governed AI agents](/manual/governed-ai-agents.html).

## Ready for quantum computers

Traffic that is recorded today can be read the day a quantum computer breaks its encryption. Camel has
[post-quantum cryptography](/manual/security.html#_post_quantum_cryptography) for both sides of that:
for connections, where TLS prefers a post-quantum key exchange when your JDK has one, and for the
messages themselves, with ML-KEM to encrypt and ML-DSA to sign.

## And when somebody finds something in Camel

They will, as in any software that is looked at this closely. In 2026 Camel published 167 security
advisories, and 3 the year before. AI tools were used to search Camel for security problems, and what
they found was fixed, released and published with the versions it affects.

So stay on a supported release, and take the patch releases: that is how you get these fixes.
[How we handle it](/trust/#a-busy-advisory-page-is-a-good-sign) is on the Trust page, and every advisory is
on the [Security](/security/) page.

<p>
<a class="button dark" href="/manual/security.html">Secure your integration</a>
<a class="button light" href="/security/">Security advisories</a>
</p>

**Read next:** [Why teams trust Apache Camel](/trust/), release cadence, security in the open and the community. Part of [Why Camel](/why-camel/).
