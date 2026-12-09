---
title: "Round 5: a new local model, and one week from 74 to 93 percent"
date: 2026-12-09
draft: false
authors: [davsclaus]
categories: ["AI", "Tooling"]
keywords: ["apache camel", "AI", "local model", "ollama", "qwen", "coding agent", "MCP", "camel cli", "split", "camel 4.25"]
preview: "The fifth round of our work to make Camel easy to use for any AI model. We switched the local model to Qwen4, which is faster but started lower than the model before it. One week of fix in the day, measure at night took it from 74 to 93 percent on our intermediate examples. Along the way we found Camel traps that people fall into too."
---

This is the fifth post in a series about making Camel easy to use for any AI model: the frontier models in the cloud, and especially the models that are small enough to run on your own laptop or a mini PC. The [first](/blog/2026/09/camel-local-model-benchmark/), [second](/blog/2026/09/camel-local-model-benchmark-round-2/), [third](/blog/2026/10/camel-local-model-benchmark-round-3/) and [fourth](/blog/2026/10/camel-local-model-benchmark-round-4/) posts show how it works. A local model builds and changes Camel routes, with the [camel-jbang-mcp server](/manual/camel-jbang-mcp.html) as its tools. A frontier model reads every step that failed. We fix whatever in Camel made it fail, and run again.

The machine has not changed: a Mac mini with 64 GB of memory, Ollama, and Camel on the main branch. What changed is the model.

## A new model: faster, but it started lower

Until December we used `qwen3.6:35b-mlx`. In November it reached about 80 percent on our intermediate examples, and stayed there.

Then Qwen4 came out. We use `qwen4:35b-a3b-nvfp4`. It is about the same size in memory (24 GB with a context of 64K tokens), and each step takes about a third less time: a median of 35 seconds instead of 55.

On its first night it scored lower than the old model on the same examples:

| | qwen3.6 (Nov 28) | qwen4, first night (Dec 4) |
|---|---|---|
| intermediate examples (10 examples, 34 steps) | 80% | 74% |
| first examples (11 examples, 38 steps) | 95% | 95% |
| median time of a step | 55 s | 35 s |

The new model was better at the hard steps. A Kafka step passed 8 of 8 times, where the old model passed 2 of 6. A JMS step and an LLM step did the same. But it had one big weakness: in 54 of its 72 failed steps it read the docs again and again, and used all of its 25 tool calls without writing a file. The old model did that 4 times.

So that is where we looked first.

## One week of fix in the day, measure at night

| run | intermediate examples | first examples |
|---|---|---|
| night of Dec 4 | 74% | 95% |
| day of Dec 5 (4 rounds) | 78% | 96% |
| night of Dec 5 | 83% | 97% |
| night of Dec 6 | 86% | 95% |
| night of Dec 7 | 89% | 97% |
| night of Dec 8 | **93%** | **97%** |

Each night runs every example 8 to 10 times. The intermediate examples are the six from [round 4](/blog/2026/10/camel-local-model-benchmark-round-4/), plus AWS S3 and SQS, SFTP, a batch file, and a Citrus test.

### Why the model read the docs in a loop

Most of the reading loops had a cause on our side.

- **An answer that ignored the question.** The model asked for one section of an EIP page, such as "Splitting modes" of the Split EIP. The tool did not support sections of EIP pages, so it sent the top of the page each time and gave no sign of that. The model asked again, with other arguments. Now the tool sends the section, or says which sections exist.
- **An example the model copied.** Our tool description said "the Camel version, e.g. 4.17.0". The model added a Camel version to 6 percent of its calls, often 4.17.0, and got the docs of an old Camel. When it invented an old version itself, such as 4.10.0, it got catalogs without the doc pages, which Camel has had only since 4.22. Now the descriptions have no example version, and an answer for another version says so. *If you write tool descriptions for an MCP server: a model copies your examples.*
- **Missing docs.** The Citrus YAML test DSL had no docs that the tools could give, and neither did the Rest DSL pages. The step that writes a Citrus test went from 0 of 12 to 8 of 9 when the tools could answer.
- **The same question in other words.** The tools now notice when the model asks the same thing for the third time, and from the fourth time they refuse and tell it to write the file. Since Dec 8, a call with other arguments that gets the same answer counts as the same question. In one run the model had asked for one section 14 times, each time with one more option, such as a larger limit.

After these fixes, steps that end with no file written went from 20 percent of all steps to under 2 percent.

### Which EIP for "send to the endpoints in the order"?

One step asks: send each order, with a recipient list, to two endpoints that come from the order. The model often picked the Dynamic Router, or a Multicast with two `toD`. The doc answers of these EIPs now end with the same advice: use `toD` for one endpoint, as it is the simplest. Use `recipientList` when there are several endpoints, or when you need options such as parallel processing or an aggregation strategy. The step went from 3 of 9 to 10 of 10.

## Camel traps that people fall into too

Most of what the model fails on is unclear for people too. These came up in December.

**Counting in a split.** Each part of a split runs on a copy of the message. A counter that the parts add to, in a variable, a property or a header, is gone after the split. The message after the split is the one from before it, unless the split has an aggregation strategy. In the same way, `CamelSplitSize` and `CamelSplitIndex` are set on the parts only. The model wrote "done: 1 lines" and "done:  lines" at the end of a file with many lines. The YAML DSL validator now reports all of these and says what to write instead. Early in December this step almost never passed, with any model. Now it passes 9 of 10 times.

**Simple has no plus sign.** `${variable.lines} + 1` is the text "0 + 1". The check now says to write `${variable.lines}++`, or to use `${sum(...)}`.

**Groovy and exchange properties.** In a Groovy script, `exchange.properties` does not have the properties that Camel sets itself, such as `CamelSplitIndex`. `exchangeProperty` has them. The Groovy docs now say so.

**Insert or update.** "Insert the customer, or update it when it is there" is a common question. The SQL component docs now show the statement for each database, with named parameters from a Map body, in YAML first.

**Citrus.** A Citrus YAML test that loads a message body from a file whose name has a test variable never resolves the variable. We reported it to the Citrus project ([citrus#2211](https://github.com/citrusframework/citrus/issues/2211)).

## Honest numbers

Two things changed in how we count, and you should know both.

**A step passes when the last version is right.** Until Dec 7, a step failed when any error came up on the way, also from a version that the model then fixed. That is not how people work: you try, you read the error, and you fix it. Now a step passes when the model's last version is right and logs no errors. The strict count, with no error on the way, is still in every report. For the last night it is 92 percent instead of 93. On the first qwen4 night it made no difference on the intermediate examples.

**We fixed our own checks three times.** Two checks failed steps that were right. A Citrus test can keep its expected body in a file, and a log line can use a test variable. One check was too easy on the SFTP example. Each change is about one percentage point.

The scores above are not a comparison of the two models. We did not run qwen3.6 again on the newest Camel. The fixes are in the tools and the docs, not in the model, so they help any model, and qwen3.6 would very likely gain too. The only fair comparison is the first night.

## What still fails

The model now passes 93 percent of the intermediate steps. What it still gets wrong is mostly not a gap in Camel:

- It goes on reading after the tools refuse to answer the same question again. This happened in 9 of the 34 failed steps of the last night.
- It logs a whole list where the request asks for the number of lines, `pick [{sku=CAMEL-MUG, qty=3, price=9.5}] line(s)`, and says the result is correct.
- It ignores a note that its change lost the message body.

A tool can only say it. This is where a person looks at the result and says "that is a list, I want the count".

## The person steers

The benchmark is a stress test: a model alone, which is harder than a normal working day. In daily work a person steers, and a local model makes that person fast. The new model first scored lower than the old one. One week of fixes in Camel then took it 20 points higher.

The fixes stay in Camel, for people and for every AI model. Those from October and November are in Camel 4.24. The December fixes will be in Camel 4.25.
