---
title: "Kaoto v2.0 release"
date: 2024-06-10
draft: false
authors: [lordrip]
categories: ["Releases", "Tooling"]
keywords: ["apache camel", "kaoto", "visual editor", "low code", "integration design"]
preview: "Kaoto 2.0 has been released"
---

<div style="text-align: center">
  <img src="CamelKaoto.jpg" alt="Tooling" height="400"/>
</div>

<br/><strong>
After previously releasing 3 technical previews, we are thrilled to finally announce the release of Kaoto 2.0, marking the first big release after the project aligned to be much closer to Apache Camel.
</strong>

## What is Kaoto?

<div style="text-align: center">
  <img src="logo-kaoto.png" alt="Tooling" height="70"/>
</div>

Kaoto, short for Kamel Orchestration Tool, is a low-code and no-code integration designer that allows users to create and edit integrations based on Apache Camel. It is extendable, flexible, and adaptable to various use cases, making it a versatile tool for integration projects. You can work both visually and also directly access the source code giving you a full round-trip editing experience.

## Kaoto in Action
<div style="text-align: center">
  {{< youtube id="S1WlAMos_64" class="video" >}}
</div>

## Where can I get Kaoto?

Our main environment is currently [Visual Studio Code](https://code.visualstudio.com/). That means Kaoto has created an extension for VS Code, which you can easily install from the VS Code marketplace. While you can go for simply installing [the Kaoto extension](https://marketplace.visualstudio.com/items?itemName=redhat.vscode-kaoto) we still suggest to install [the Extension Pack for Apache Camel](https://marketplace.visualstudio.com/items?itemName=redhat.apache-camel-extension-pack) which not only comes with Kaoto but also installs additional useful extensions like the textual debugger, source code assistance and a couple of other useful extensions which makes working with Camel integrations easier. There is also [the Camel CLI](/manual/camel-jbang.html) using JBang and we strongly recommend installing that as well as it will allow you to quickly run your integrations while you are working on it, giving you quick results. You want to know more about that? Please read our more comprehensive installation guide.

<div style="text-align: center">
  <video src="installKaoto.mp4" aria-label="Install Kaoto" poster="installKaoto.poster.jpg" height="400" preload="none" muted loop playsinline controls data-autoplay></video>
</div>

## Create Routes easily

The VS Code Extension pack for Apache Camel provides you with commands to easily create Camel routes, Kamelets, Pipes and others. You can filter for these commands when you type “Camel:”, which then will show the Camel related commands only. When using these commands, we do already provide you with a template to easily get started with prototyping. You can configure the steps of the integration by clicking and selecting them, which will open up a configuration side panel you can use for your changes.

<div style="text-align: center">
  <video src="createRoute.mp4" aria-label="Create a Route" poster="createRoute.poster.jpg" height="400" preload="none" muted loop playsinline controls data-autoplay></video>
</div>

## Use the Catalog to find what you need

Apache Camel ships with a huge amount of connectors and integration patterns as well as Kamelets to be used in your integrations. We created a catalog combining these tools in a single place to let you explore and find out more about each of these in a visual way. We put in a lot of effort to make the UI easy to use and bring the right results to you with less effort and clicks. Use the provided filter tags to quickly scan for what you need and if that is not enough you can also use the filter text field to further trim down the results. Give it a try!

<div style="text-align: center">
  <video src="catalog.mp4" aria-label="Catalog" poster="catalog.poster.jpg" height="400" preload="none" muted loop playsinline controls data-autoplay></video>
</div>

## Working with Expressions

Kaoto provides you support when working with expressions. We support all languages that are part of Apache Camel and provide you with a language selector and the expression editor.

<div style="text-align: center">
  <video src="expression.mp4" aria-label="Expression editor" poster="expression.poster.jpg" height="400" preload="none" muted loop playsinline controls data-autoplay></video>
</div>

## Working with Data Formats

If you are working with transformations you will also use data formats. Kaoto allows you to easily select from predefined formats and configure them properly.

<div style="text-align: center">
  <video src="dataformat.mp4" aria-label="Dataformat editor" poster="dataformat.poster.jpg" height="400" preload="none" muted loop playsinline controls data-autoplay></video>
</div>

## Adding global configurations

The Canvas now supports additional entities, like RouteConfiguration and RestConfiguration allowing for more complex and detailed workflows.

<div style="text-align: center">
  <video src="newEntities.mp4" aria-label="New entities" poster="newEntities.poster.jpg" height="400" preload="none" muted loop playsinline controls data-autoplay></video>
</div>

## Enable / Disable Steps

You can now easily enable and disable steps of your flow to help you prototyping even more efficiently.

<div style="text-align: center">
  <video src="enableDisable.mp4" aria-label="Enable and Disable a step" poster="enableDisable.poster.jpg" height="400" preload="none" muted loop playsinline controls data-autoplay></video>
</div>

There are many more changes and improvements for you to discover. Try it out!

## Let's build it together

Let us know what you think by joining us in the [GitHub discussions](https://github.com/orgs/KaotoIO/discussions). Do you have an idea how to improve Kaoto? Would you love to see a useful feature implemented or simply ask a question? Please do so [here](https://github.com/KaotoIO/kaoto/issues/new/choose). 

You can also join the [Kaoto channel](https://camel.zulipchat.com/#narrow/stream/441302-kaoto) on the Camel Zulip Chat.

You can also check out our [examples repository](https://github.com/KaotoIO/kaoto-examples) to see some more advanced use cases which were set up using Kaoto.

<div style="text-align: center">
  <ins>All contributions are welcome!</ins>
</div>

## What comes next?

Our journey just started and we have a full backlog of exciting functionalities to work on. Kaoto 2.1 is already planned and scheduled for the end of June. You can find a more comprehensive Roadmap on [the Kaoto website](https://kaoto.io/roadmap/) or alternatively check out our [GitHub Planning Board](https://github.com/orgs/KaotoIO/projects/14/views/1).

Kaoto continues to be available as [a VS Code extension](https://marketplace.visualstudio.com/items?itemName=redhat.vscode-kaoto), ensuring seamless integration into your development environment. We also host [a showcase environment](https://kaotoio.github.io/kaoto/) accessible in your browser for easy exploring.

---
<br/><br/>
<div style="text-align: center">
We invite you to explore these exciting new features and
unleash your inner Integration Wizard.
<br/><br/>
  <img src="integrationWizard.jpg" alt="Integration Wizard" height="400"/>
<br/><br/>
Give it a try today and <a href="https://github.com/orgs/KaotoIO/discussions">tell us</a> about your experience!
</div>
