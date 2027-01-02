---
title: "Five Mule applications on Camel, with the same answers"
date: 2027-02-01
draft: true
authors: [davsclaus]
categories: ["Usecases", "Tooling"]
keywords: ["apache camel", "mule", "mulesoft", "dataweave", "groovy", "migration", "api-led", "openapi", "yaml dsl", "camel cli", "citrus", "camel 4.25"]
preview: "How far do you get from Mule to plain Apache Camel, without a migration tool? Five Mule 4 applications, a standard AI assistant, and 238 recorded cases."
---

A post on social media about moving from Mule to Camel made me curious. How far do you get with plain Camel, without any
special migration tool or product?

I also had an idea to try: do not move the Mule flows and the DataWeave scripts at the same time. First move the flows, and
let Camel run the scripts as they are. Then replace the scripts, at your own pace.

So I took five Mule 4 applications from a public example, and had an AI assistant move them to Camel. Writing the routes is
the easy part. The hard question comes after: does it still do the same? To answer that, the result had to
pass 238 cases that were recorded on Mule. It passes all of them, and you can run
[the whole example](https://github.com/davsclaus/mule-to-camel-example) yourself.

## The applications

[mule-api-led](https://github.com/JohnnyMatteus/mule-api-led) by Johnny Santos is an API-led design in Mule 4. A student
enrols in a class from a phone. One application serves the phone, one runs the enrolment, and three stand in front of a
studio system, a payment processor and an ERP. The enrolment holds a seat, charges the card, confirms the seat and
registers the sale. When the card is declined, it gives the seat back.

It is small, but it has what makes real integrations hard: retries, timeouts, idempotency keys, an undo, and an ERP that
answers `200` when it means no.

This is the enrolment on Camel, drawn by the Camel CLI from the route files:

![The enrolment application: the API at the top, six numbered steps, and the three systems it calls at the bottom](enrolment-overview.png)

## Record first

The old system is the specification. Its source tells you what it should do, and its answers tell you what it does.

I was lucky here. Williams Penka had already moved the same applications to Camel on Quarkus, and
[wrote about it](https://blog.rmia.io/migrating-mulesoft-applications-to-camel/). That work includes 238 cases, recorded on a
real Mule runtime. Each case has a request, what the called systems answered, and what the application must send and answer.
They cover declined cards, full classes, systems that are slow or down, accents, emoji, and amounts that round badly.

Recording also finds bugs. Every paid enrolment in the original answered `500`, _after_ the card was charged. Williams
fixed that before the recording, so the Camel version follows the fixed behaviour.

## Step 1: keep DataWeave

A migration from Mule changes two things: the platform, and the language of the mappings. Change both at once, and you
cannot tell where a difference comes from. So I wanted to see how many of the DataWeave scripts Camel can run out of the box.

All 29, once we had fixed the problems that these scripts showed us in Camel. The fixes are in Camel 4.25.

Camel runs DataWeave scripts with the [DataSonnet](/components/next/languages/datasonnet-language.html) language. In
step 1 the routes are new, in YAML, and the API contracts and all 29 `.dwl` files are copied without changing a byte. A mapping
is one step in the route:

```yaml
- transform:
    description: ERP answer to receivable
    expression:
      datasonnet:
        resultType: java.lang.String
        bodyMediaType: application/x-java-object
        outputMediaType: application/json
        expression: resource:classpath:dw/finerp-to-receivable.dwl
```

The rest maps well too. The APIkit router is the [Rest DSL with the OpenAPI contract](/manual/rest-dsl-openapi.html),
`until-successful` is a redelivery policy, and the global error handler is a
[route configuration](/manual/route-configuration.html). The
[README](https://github.com/davsclaus/mule-to-camel-example#from-mule-to-camel) has the full table.

## Step 2: move to Groovy

Running the old scripts is a good first step, but not where you want to stay. Few developers outside the Mule world know
DataWeave. For me, Groovy is the best choice to replace it:

- It is a real programming language that looks like Java and JavaScript, so most developers can read it on the first day.
- It is compact, and handles JSON, text and dates well.
- AI models know it very well. It has been around for more than 20 years, with a lot of public code to learn from. That
  matters when an AI writes your mappings, and also when it has to explain or change them later.

You do not have to do this in one go. Each mapping is one step in a route that points to one file. Replace one, play the
same cases again, and take the next when you have time. This is one of them, before:

```dataweave
%dw 2.0
output application/json
---
{
    id: "rcv-" ++ payload.NR_DOCUMENTO,
    reference: vars.reference,
    status: if (payload.ST_TITULO == "L") "SETTLED" else "OPEN",
    erpDocumentNumber: payload.NR_DOCUMENTO
}
```

And after:

```groovy
def number = body.NR_DOCUMENTO
assert number != null : 'The ERP sent no document number'

result = groovy.json.JsonOutput.toJson([
    id               : "rcv-$number".toString(),
    reference        : variable.reference,
    status           : body.ST_TITULO == 'L' ? 'SETTLED' : 'OPEN',
    erpDocumentNumber: number
])
```

The `assert` is there because DataWeave fails when it joins a text with a missing value, and Groovy happily makes
`rcv-null`. One of the recorded cases checks that.

What about the other languages?

- **[Simple](/components/next/languages/simple-language.html)** is built into Camel, and is still the best choice for
  conditions and single values. The routes in both steps use it for that. For whole messages it is too limited: it did 3 of
  the 16 mappings, not counting the error answers.
- **jq** did 8 of the 16. It is good at reshaping JSON, but not at dates and accented letters.
- **XSLT** is what you get when you draw the mappings, with the [Kaoto DataMapper](https://kaoto.io/docs/datamapper/). That
  can be a good way to make a new mapping. But the mappings of a Mule application are scripts already, and the shortest way
  is from one script to another.

The example has the Groovy version only.

## What the recordings did not have

No case had a request that the API contract refuses, such as a missing field or an unknown path. Mule answers those with
the error format of the API. Camel answered with plain text, and all 238 cases still passed.

So the AI wrote 40 of these requests, eight for each application, from the error catalog in the Mule source. Camel 4.25
then got what was missing: a template for each status code, next to the
[request validation](/manual/rest-dsl-validation.html).

```yaml
- restConfiguration:
    clientError:
      - status: "404"
        body: |-
          {
            "code": "RESOURCE_NOT_FOUND",
            "message": "Recurso não encontrado",
            "correlationId": "${escape(json,${header.X-Correlation-ID} ?: ${exchangeId})}"
          }
```

If you take one thing from this post for your own migration, send one request of each kind that should be refused.

## The result

| | Mule | Camel, step 1 | Camel, step 2 |
|---|---|---|---|
| Recorded cases that pass | recorded here | 238 of 238 | 238 of 238 |
| Refused requests that pass | not tested | 40 of 40 | 40 of 40 |
| API contracts | 5 | the same files | the same files |
| Mappings | 29 DataWeave files, 592 lines | the same files | 21 Groovy files, 209 lines |
| Flows or routes | 1,095 lines of XML | 2,574 lines of YAML | 2,530 lines of YAML |
| Java code | none | none | none |

Lines are without blank lines. The DataWeave files include comments, and shared modules that the Groovy version does not
need. The YAML is longer because it is in the full form that visual editors use. That has a benefit: the routes open in
[Kaoto](https://kaoto.io/), so a team that is used to a drawing of the flow still has one.

![The ERP application in Kaoto](kaoto-erp.png)

## No Java, and no build

There is no Java source code in the result, and no `pom.xml`. An application is a folder with YAML routes, Groovy scripts,
the API contract and a properties file. The [Camel CLI](/manual/camel-jbang.html) runs that folder as it is.

This suits an AI very well. It works in small steps: change something, run it, look at what happened, and try again. With
the CLI, each step is one command, and the answer is text that the AI can read:

| To | The AI used |
|---|---|
| check a route before running it | `camel validate yaml` |
| start an application, in a few seconds | `camel run .` |
| run the Citrus tests | `camel test run` |
| draw the diagrams, also the one above | `camel cmd route-diagram`, `camel cmd route-topology` |
| break something on purpose | `camel cmd chaos-load` |
| check the libraries for known vulnerabilities | `camel dependency audit` |
| make a Spring Boot or Quarkus project | `camel export` |

So the AI did not have to set up a project, wait for a build, or guess whether a route works. People can work in the same way.
And when you do want a Maven project, the last command makes one, with the same routes.

## What I asked the AI

An AI assistant did the migration: Claude Code, with the Opus 5.6 model that anyone can use. This is the request that
started it, exactly as I typed it. It is not a clever prompt. I wrote it in a hurry, because I had to leave and my wife was
already calling for me. "The reactor" is the build of Camel's development version, and "that mule example" was already
cloned:

> the reactor is building when done, can we try snapshot with that mule example and see where we are
>
> also can you analyze how to migrate this to a vanilla camel application, and see if we can keep using the dataweave script as-is
> and also how you would convert this to something else like camel simple, or groovy, etc
>
> as one part of escaping mule is also to get rid of dataweave and go to use something mainstream

On my way out I also asked for diagrams, Citrus tests, YAML that opens in Kaoto, and a look at failures and observability.
Then I was gone for the evening, and the AI worked on its own.

There was no secret Camel knowledge in it, and no migration tool. I gave the AI no instructions on how to migrate from Mule.
What it read is public: the Camel documentation, examples and source code, the Mule source, Williams' migration with its
recordings, and the Mule guides of [Camel Kit](/camel-kit/next/migration-mulesoft.html), which I did not use
here (more about it below). It read the documentation from a copy on my disk, and it is the same text as on this website. There, it starts at
[llms.txt](https://camel.apache.org/llms.txt), an index of the Camel documentation for AI tools.

## What to be careful about

The migration took the AI less than an hour. **Do not plan your own from that number.** The recordings already existed, the
example is small and clean, the outside systems are simulated, and nobody had to approve anything. The AI had also seen the
DataWeave scripts before: earlier that day it had tested them on Camel, and we fixed the problems that it found.

Writing the routes is no longer the slow part. Knowing exactly what the old system does, and proving that the new one does
the same, is.

Some things do not move along. Camel is not an API gateway, so API policies and client ids need another home. And there was
no load test.

## Try it

The example needs Java 21, [JBang](https://www.jbang.dev/), Node.js and Camel 4.25:

```bash
git clone https://github.com/davsclaus/mule-to-camel-example.git
cd mule-to-camel-example
./chain.sh start step-2-groovy
./chain.sh enrol
./chain.sh stop
```

To play all the recorded cases:

```bash
(cd test/replay && npm install)
test/replay/replay.sh step-2-groovy
```

For your own applications, start with the smallest one. Record it, move it, replay it, and only then replace its mappings.
If you use an AI coding agent, point it to our [guide for migrating to Camel](https://camel.apache.org/llms/migration.md),
which has the same method.

## What comes next: Camel Kit

One prompt was enough for five small applications. It is not how you should move a hundred of them.

For bigger projects we are working on [Camel Kit](/camel-kit/next/index.html). It gives your AI coding agent a workflow in
stages. It analyses the source, and writes down what it found and what is still open. You review and approve that, and then
it plans the work, builds the Camel routes and verifies them. [Migration](/camel-kit/next/migration.html) is one of these workflows, for MuleSoft and also for Microsoft
BizTalk Server, JBoss Fuse and older Camel versions. There are other workflows too, such as building new integrations.

Camel Kit is work in progress, and Luigi De Masi is leading the effort. If you have a large migration ahead of you, it is
a good time to try it and tell us what you need.

## Thanks

Many thanks to Johnny Santos for the applications, and to Williams Penka for the recordings. Both are open source, and this
post would not exist without them.
