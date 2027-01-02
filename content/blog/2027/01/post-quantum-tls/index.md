---
title: "Post-quantum TLS in Camel: update the JDK, keep your routes"
date: 2027-01-20
draft: true
authors: [croway]
categories: ["Camel", "Security", "Howtos"]
keywords: ["apache camel", "tls", "ssl", "post-quantum", "pqc", "ml-kem", "x25519mlkem768", "jep 527", "jdk 25", "jdk 21", "https", "kafka", "jms", "mtls"]
preview: "For the common Camel components, post-quantum TLS is a JDK update: no route change. How to set up TLS, what keeps it classical, and how to check it."
---

<!--
BEFORE PUBLISHING
- JDK 21.0.14 was not out when this was written (planned for 2027-01-19). Check that it is released, and that it
  negotiates X25519MLKEM768 by default. Until then its row in the JDK table is a plan, not a result.
- Check the NIST page for the stricter timeline it announced.
- Read the post, set `draft: false`, delete this comment.
-->

Encrypted traffic recorded today can be decrypted later, once a large enough quantum computer exists. TLS 1.3 has an
answer: `X25519MLKEM768`, a key exchange that combines the classical X25519 with the post-quantum ML-KEM. In December,
NIST asked organizations to
["aggressively accelerate"](https://www.nist.gov/pqc/nist-statement-implications-recent-research-cryptographic-security)
their move to post-quantum cryptography.

For the common Camel components, the move is a JDK update. The routes and the TLS configuration stay as they are.

## Which JDK

| OpenJDK | Default TLS 1.3 key exchange |
|---|---|
| 27 | `X25519MLKEM768` |
| 25.0.5 and later | `X25519MLKEM768` |
| 21.0.14 and later | `X25519MLKEM768` |
| Older 25 and 21 updates | X25519 |
| 17 | X25519; the backport is merged, but not released |

In a container, the JDK comes from the base image. Rebuild your application on a current image, such as
`eclipse-temurin:25` or `ubi9/openjdk-25`: restarting the old one is not enough. The Camel CLI picks the image from the
Java version of your project.

The other side does not have to be ready: the client offers both, and the server picks X25519 if that is all it knows.

## HTTPS with a private CA

A common TLS setup is a client that calls a server whose certificate comes from a private certificate authority.
With Camel Main or Quarkus:

```properties
camel.ssl.enabled = true
camel.ssl.trustStore = file:/etc/myapp/truststore.p12
camel.ssl.trustStorePassword = changeit
camel.component.https.useGlobalSslContextParameters = true
```

With Spring Boot:

```properties
camel.ssl.config.trust-managers.key-store.resource = file:/etc/myapp/truststore.p12
camel.ssl.config.trust-managers.key-store.password = changeit
camel.component.http.use-global-ssl-context-parameters = true
```

Mind the last line. In Camel Main and Quarkus, `https` is a component of its own, and `camel.component.http` does not
configure it. On Spring Boot it is the other way around: `camel.component.http` covers both, and
`camel.component.https` is ignored.

From Camel 4.20 to 4.22, Camel Main ignores the trust store when there is no key store, and logs a warning:
`SSL is enabled but no keystore is configured`. Set `camel.ssl.keyStore` as well, or upgrade to 4.23 or later.

For mutual TLS, add a key store with the certificate and the private key of the client:

```properties
# Camel Main and Quarkus
camel.ssl.keyStore = file:/etc/myapp/client.p12
camel.ssl.keystorePassword = changeit

# Spring Boot
camel.ssl.config.key-managers.key-store.resource = file:/etc/myapp/client.p12
camel.ssl.config.key-managers.key-store.password = changeit
camel.ssl.config.key-managers.key-password = changeit
```

## The other components

Not every component takes its TLS settings from Camel. Many leave them to the client library or to the runtime:

| Component | Where TLS is configured |
|---|---|
| HTTP server | `server.ssl.bundle` on Spring Boot, `quarkus.tls.*` on Quarkus, `camel.ssl.keyStore` and `camel.server.useGlobalSslContextParameters=true` with Camel Main |
| CXF | Producer: `sslContextParameters` on the endpoint. Consumer: the HTTP server |
| Kafka | `camel.component.kafka.security-protocol=SSL` with the `ssl-truststore-*` options, or `sslContextParameters` |
| JMS | The connection factory: `sslEnabled=true` in the URL for Artemis, the cipher suite `*TLS13ORHIGHER` for IBM MQ |
| SQL, JDBC | The JDBC URL, such as `sslmode=verify-full` for PostgreSQL |
| AWS | Nothing to set, unless you chose the CRT client of the SDK, which has its own TLS |

With these settings, all the clients offer `X25519MLKEM768` on JDK 25.0.5, and the servers accept it. The mail, AMQP,
RabbitMQ and MongoDB clients offer it too. I captured the handshakes with Camel 4.25.0-SNAPSHOT, Camel 4.24.0 on Spring
Boot, and Camel Quarkus in JVM mode. HTTP on the older 4.18.6 LTS does the same. The clients talked to stub servers, so
check the connections to your own brokers and databases.

## What keeps a connection classical

* **TLS 1.2:** the hybrid key exchange exists only in TLS 1.3. Look for settings that pin the version, such as
  `sslEnabledProtocols=TLSv1.2` for Kafka, `mail.smtps.ssl.protocols=TLSv1.2` for mail, or a `TLS_ECDHE_*` cipher
  suite for IBM MQ.
* **A fixed list of groups:** `camel.ssl.namedGroups` or `-Djdk.tls.namedGroups` with only classical groups, such as
  `x25519,secp256r1`, turns it off with no warning. Remove the setting, or put `X25519MLKEM768` in front.
* **The other side:** PostgreSQL needs version 18, OpenSSL 3.5 and
  [the group in `ssl_groups`](https://neon.com/blog/post-quantum-tls-for-postgres), which is not in the
  [default list](https://www.postgresql.org/docs/current/runtime-config-connection.html#GUC-SSL-GROUPS). IBM MQ queue
  managers need [version 10](https://www.ibm.com/docs/en/ibm-mq/10.0.x?topic=mq-quantum-safe-tls) on AIX, Linux or
  Windows, without FIPS mode. A load balancer in front of your application counts too.

Also, the first message of the client is larger: about 1,600 bytes instead of 400 in my captures, which usually takes two
TCP packets. If a connection hangs after the update, suspect an old firewall or proxy.

## Check it

For a server, use OpenSSL 3.5 or later:

```text
$ openssl s_client -connect localhost:8443 </dev/null | grep -E 'group|Temp Key'
Negotiated TLS1.3 group: X25519MLKEM768
```

A classical connection prints `Peer Temp Key: X25519, 253 bits` instead. To try it, run the
[http-ssl example](https://github.com/apache/camel-spring-boot-examples/tree/main/http-ssl) of Camel Spring Boot.

For a client, start the JVM with `-Djavax.net.debug=ssl:handshake` and find the `key_share` of the `ServerHello`:

```text
"key_share (51)": {
  "server_share": {
    "named group": X25519MLKEM768
```

To refuse classical connections altogether, allow only this group and the TLS 1.3 cipher suites. With Camel Main or
Quarkus:

```properties
camel.ssl.namedGroups = X25519MLKEM768
camel.ssl.cipherSuitesInclude = TLS_AES_.*,TLS_CHACHA20_.*
```

This covers only the components that use the `camel.ssl.*` settings. Do it only when you control both sides: a peer that
is not ready can no longer connect.

## What comes next

Certificates still use classical signatures, typically RSA or ECDSA. They are less urgent, because a signature cannot be
forged after the fact to read recorded traffic. OpenJDK 25 and 27 cannot use post-quantum ML-DSA certificates in TLS;
the support is merged for JDK 28.

TLS protects data in transit only. To protect the message itself, see the [PQC component](/components/next/pqc-component.html).
The [JSSE Utility](/manual/camel-configuration-utilities.html#_post_quantum_cryptography_pqc_tls_configuration) page has
all the TLS options.
