---
title: "Camel K 2.12.0"
date: 2026-12-11
draft: false
authors: [squakez]
categories: ["Releases"]
keywords: ["apache camel", "camel k", "kubernetes"]
preview: "What's new in Camel K 2.12.0!"
---

*© Museo Nacional del Romanticismo, Madrid

We're happy to announce the availability of Apache Camel K version 2.12.0. This last release of the year has many new features that **enrich the ecosystem around Camel K** and will let you better integrate with side projects such as [Camel Monitor operator](https://camel-tooling.github.io/camel-dashboard/docs/installation-guide/advanced/operator/), [KEDA](https://keda.sh/) and [CertManager](https://cert-manager.io/).

See the warning emoji (⚠️) to understand which new feature can impact the upgrade process.

## Container registry in development profile

The first feature we want to introduce is a development feature that will **simplify a lot the user experience** of newbies and your capability to quick install and demo Camel K. By default we have introduced a development container registry, which is ephemeral and will be used by the Camel K operator to store the container images created for your applications.

⚠️ In a production environment or any environment where you control the container registry you will have to remove the `ENABLE_DEV_REGISTRY` which is enabled by default.

## CertManager automatic discovery

We've introduced the integration with CertManager in the `ingress` trait. CertManager is a widely adopted project used to issue certificates and with the new feature you can tell your **Camel applications to be issued with a certificate** accordingly. You can provide the certificate issuer via `tlsIssuerName` and `tlsIssuerKind` parameters or even go a step further and fully automate the autodiscovery using `tlsCertManagerAuto` parameter.

The operator will be in charge to discover the existing configuration (if the CertManager is available in the cluster) and to set it up the required configuration for you.

## KEDA autoscalers

We had already integrated KEDA since a while. However, the most interesting feature we had, which is, the possibility to discover automatically the configuration was only available for Kafka scaler. We did a peak of developments (many thanks to all the contributors) and we have now a very wide set of autoscalers for a larger kind of systems:

* activemq
* aws2-sqs
* azure-servicebus
* jms
* kafka
* nats
* pulsar
* spring-rabbitmq

While you can continue to configure manually for any system (including the ones listed), through the autodiscovery feature, you will reduce the amount of configuration required and **automatically discover the endpoints where your service is running**.

## CamelMonitorAvailable condition

Since version 2.10 we have promoted the monitoring of Camel applications deployed via Camel K with the Camel Monitor (and Camel Dashboard UI) project. This is even more integrated in this new release by adding a new condition in the `Integration` custom resource which will tell you if the **application is monitored by a Camel Monitor** operator (via `CamelMonitorAvailable` condition).

## NetworkPolicy management

We're living a time where security is always more a sensitive subject. For this reason we've decided to simplify the enablement of `NetworkPolicy` for any Camel application which exposes an HTTP based connection. In the `service` trait you can enable the related parameters in order to automatically manage a `NetworkPolicy` resource and **secure the access to your applications** accordingly. As an example:

```yaml
spec:
  traits:
    service:
      enabled: true
      networkPolicyEnabled: true
      networkPolicyNamespaceSelector:
        kubernetes.io/metadata.name: backend
      networkPolicyPodSelector:
        app: my-client
```

## Flag to skip the camel-observability-services dependency

In the previous release we've made this option as a default as such a component is thought to help you in setting automatic tuning for cloud native observability. Now we're letting you disable the dependency using `camel` trait `skipObservabilityServices` parameter (default `false`). We understand that there are cases where you don't want this component. Nevertheless we strongly advice to keep it enabled when there are no real reasons why to disable it and be able to have a **conventional observability configuration** by default.

## Secure operator metrics endpoint

We've added a new optional environment variable `METRICS_CERT_DIR` which you can use to provide the directory where you want to serve a TLS certificate and be able to **expose the operator metrics endpoint via https**.

## Default and namespaced IntegrationProfile

The `IntegrationProfile` setting is the way to **organize common configuration** for your set of `Integration` resources. From now on this is the order that the operator will follow:

1. User-provided profile (via resource annotation): The resource specifies the profile name in the `camel.apache.org/integration-profile.id` annotation.
2. Namespace-annotated profile (via namespace annotation): If the resource has no annotation, the operator checks if the Kubernetes `Namespace` has a `camel.apache.org/integration-profile.id` annotation designating the default profile for that namespace.
3. `default` profile convention: If neither the resource nor the namespace is annotated, the operator looks for an `IntegrationProfile` named `default` in the same namespace.
4. Default operator configuration: If no profile is found, the operator falls back to its baseline configuration configured via operator environment variables.

## Default global operator to "camel" Namespace

We have changed the default namespace when installing a global operator (any non OLM based installation) to "camel" namespace. This is going to help organizing the presence of other "camel-based" operators (i.e., Camel Monitor operator) in a **common namespace**.

⚠️ Mind this change if you're upgrading from a previous global installation and change the namespace resources to `camel-k` to keep the old configuration.

## Removals

Here a list of features that were already deprecated and reached their EOL support in 2.12.0 release:

* Syntethic Kits
* Synthetic Integrations
* `kamel run --dev/--sync` options
* `kamel delete/get/kit` subcommands
* Logging, Master and Telemetry traits

## Path to version 3

Just as an heads up, we've started designing and do preliminary work for [**a new Camel K major version** (version 3)](https://github.com/apache/camel-k/blob/main/proposals/v3-architecture.adoc) which we plan to deliver in 2027. It's not yet clear if we will still release a 2.x (hence 2.13) before version 3 is available, but we'll surely keep the community updated with any advance on that subject. So, stay tuned as 2027 will bring more fresh news for sure!

## Main dependencies

The operator was built with Golang 1.27 and the Kubernetes API is aligned with version 1.37. The default runtime version is the Quarkus Platform version `3.40.2` which is aligned with Camel `4.22.2`.

## Full release notes

We had done more stuff, here the full [2.12.0 release notes](https://github.com/apache/camel-k/releases/tag/v2.12.0) if you want to learn more about this release.

## Stats

Here some stats that may be useful for development team to track the health of the project (release over release diff percentage):

* Github project stars: 940 (+1.2 %)
* [Docker pulls over time](https://hub.docker.com/v2/repositories/apache/camel-k/): 2639655 (+2.3 %)
* Unit test coverage: 65.5 % (+2.3 %)

# Thanks

Thanks a lot to our contributors and the hard work happening in the community. Feel free to provide any feedback or comment using the Apache Camel available channels.
