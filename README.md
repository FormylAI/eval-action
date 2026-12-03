# formyl eval: the GitHub Action

Runs your agent over a [formyl](https://formyl.ai) dataset on each pull request, compares the run with a baseline,
comments the verdicts on the pull request, and fails the check when a scorer you name is worse.

It runs your command as `formyl eval` does (the same engine, bundled: nothing is fetched from a registry in your CI),
and applies the same gate.

```yaml
name: eval

on:
  pull_request:
  push:
    branches: [main] # keeps a fresh baseline on the default branch

permissions:
  contents: read
  pull-requests: write # the comment

# A new push to a pull request cancels its eval still running (that run stays running in formyl, unfinished).
concurrency:
  group: formyl-eval-${{ github.event.pull_request.number || github.ref }}
  cancel-in-progress: true

jobs:
  eval:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-node@v5
        with:
          node-version: 24
      - run: npm ci
      - uses: FormylAI/eval-action@v0
        with:
          project: support
          dataset: refunds
          command: node agent.ts
          scorers: |
            accuracy
            tone
          api-key: ${{ secrets.FORMYL_API_KEY }}
        env:
          # What your agent itself needs (its model's key, formyl's ingest key for its traces).
          OPENAI_API_KEY: ${{ secrets.OPENAI_API_KEY }}
          FORMYL_INGEST_KEY: ${{ secrets.FORMYL_INGEST_KEY }}
```

Pin the Action to a full commit SHA if your policy asks for it; `v0` moves to each `0.x.y` release.

## Permissions

The comment is written with `github-token` (the job's `GITHUB_TOKEN` by default), which needs
**`pull-requests: write`**. Without it the Action warns, writes the comparison to the job summary, and the gate still
decides the check.

## Inputs

| Input | Default | What it is |
| --- | --- | --- |
| `project` | (required) | The formyl project's slug. |
| `dataset` | (required) | The dataset by name or ID, `name@version` for a version (the newest otherwise). |
| `command` | (required) | The command that runs your agent on one case (below). |
| `api-key` | (required) | A formyl API key with the `read` and `write` scopes, from a secret. `FORMYL_API_KEY` in the step's `env` works too. |
| `scorers` | none | The run's scorers, by name or ID, one a line or separated by commas: your own, formyl's checks, or judges (below). A `worse` verdict for one fails the check. |
| `trials` | `1` | How many times each case is run. |
| `baseline` | `main` | `main` or `rerun` (below). |
| `require-baseline` | `false` | Fail when there is no baseline to compare with. |
| `allow-uncompared` | `false` | Pass, with a note, a named scorer the gate can't judge (below). |
| `base-setup` | none | With `baseline: rerun`, a command run once in the base commit's tree before its run (`npm ci`, say). |
| `concurrency` | `4` | Commands run at once. |
| `timeout` | `300s` | A command running longer is stopped; its output is an error. |
| `scores-timeout` | `10m` | How long to wait for formyl's own check and judge scores of a run before comparing. |
| `github-token` | `${{ github.token }}` | The token the comment is written with. |
| `github-api-url` | `${{ github.api_url }}` | GitHub's REST API. |

The step's `env` may also set `FORMYL_API_URL` (default `https://api.formyl.ai`) and `FORMYL_CONSOLE_URL` (where run
links point, default `https://console.formyl.ai`). The links in the comment and `run-url` carry `?w=<workspace>` (the
key's workspace, read once with `GET /v1/me`), so the console opens them in that workspace even when another of yours
is active; when it can't be read, they are given without it.

## Judges in `scorers`

A `judge` scorer is a model judging each output with your prompt, through a provider key your team saved on formyl's
console (Model keys). Name one in `scorers` as any other:

```yaml
          scorers: |
            accuracy
            helpful
```

Once the run is finished, formyl judges each `ok` output once per judge trial (the judge's `trials`, 1 to 5), and the
Action waits for every judge trial (up to `scores-timeout`) before comparing. A judge that couldn't score an output (its
provider refused or was down, its answer unusable) records an error score saying why: it counts as scored, and the
comparison counts it `errored`. A judge's verdict gates the check as any scorer's does.

**What a judge costs, on every pull request:** each pull request's run calls your provider once per `ok` output per
judge trial (again when the provider is down or its answer can't be read), billed to your provider key, not to formyl.
A dataset of 50 cases, `trials: 1`, and a judge of 3 trials is at least 150 calls a push; `baseline: rerun` runs the
base commit too, doubling it the first time. What they cost is the run's `judgeCost` (`GET /v1/runs/{runId}`, and each
run of the comparison in `comparison-json`), which the run's page on the console (`run-url`) shows; calls whose model
formyl has no price for are counted there as unpriced, never as free.

A pairwise scorer (value type `preference`) judges two finished runs side by side, never one run, so it can't be in
`scorers` (the check fails, saying so). Pair the pull request's run and its baseline after the Action, with
`formyl pairings create --baseline <runId> --candidate <runId> --scorer <id>`; its verdict is in their comparison.

## Outputs

| Output | What it is |
| --- | --- |
| `run-id` | The run's ID. |
| `run-url` | The run's page on formyl's console. |
| `gate-failed` | `true` when the gate failed the check, else `false`. |
| `comparison-json` | The comparison as formyl's API answers it, as JSON; empty with no baseline. |

## The command

For each case and trial, the Action runs `command` with `bash -c`, from the repository's working directory, exactly as
`formyl eval` runs a one-argument command:

- the case's input as JSON on **stdin**;
- its **stdout** is the outcome (JSON, or text);
- in its environment, the step's environment and formyl's: `FORMYL_RUN`, `FORMYL_OUTPUT`, `FORMYL_CASE_KEY`,
  `FORMYL_TRIAL`, `FORMYL_METRICS_FILE`, `FORMYL_SCORES_FILE`, and `OTEL_RESOURCE_ATTRIBUTES` with `formyl.run`,
  `formyl.output` and `formyl.case_key`, so the traces your agent sends link to its output;
- it may write `{ "name": number }` metrics to `FORMYL_METRICS_FILE`, and `[{ "scorer", "value", "reason"? }]` scores
  to `FORMYL_SCORES_FILE`;
- a non-zero exit, or one past `timeout`, makes the output an error, counted in `agent_error_rate`.

The Action's own inputs never reach the command: `api-key` and `github-token` are not in its environment. Give your
agent what it needs (a model key, an ingest key for its traces) in the step's `env`. Everything in the step's `env`
does reach the command, as it would a `run:` step: so if you give formyl's key as `FORMYL_API_KEY` in `env` rather
than as the `api-key` input, your command gets it too.

The run is named `pr-<number>` on a pull request, and `<branch>@<commit>` otherwise, as the CLI names it.

## The baseline

- **`baseline: main`** (the default): on a pull request, the newest finished run of the same dataset version on
  **the branch the pull request merges into** (its base branch: `main` for most); off a pull request, on the
  repository's default branch, as `formyl eval --baseline main` finds it. Run the Action on pushes to those branches
  too (or on a schedule), so there is a fresh one. The comment gives its age, with a warning when it is over 7 days
  old. A pull request's own run is recorded on its head branch, and never on its base branch or the default branch
  (a pull request from a fork, or from the default branch into another, is recorded with no branch), so it never
  becomes another pull request's baseline.
- **`baseline: rerun`**: the Action takes the pull request's base commit (the merge commit's first parent when the
  checkout is the merge commit, as `actions/checkout` leaves a pull request: the base this run was tested against;
  else the event's base SHA), fetches it if needed, checks it out in a work tree of its own (with no git hooks),
  runs `base-setup` there if you give one, then the same command over the same dataset version and scorers, as a run
  named `base-<sha7>`, and compares with that run. A finished `base-<sha7>` run of that commit, dataset version,
  trials and scorers is reused, so a second push on the same base doesn't run it again. It takes twice as long the
  first time, and needs no run on the base branch.
  In a private repository, `actions/checkout` must keep its credentials (`persist-credentials`, its default) so the
  base commit can be fetched. The base run is recorded at its commit with no branch, so it never becomes a `main`
  baseline. Off a pull request there is no base to run: no baseline.

No baseline (none on the branch yet, or `rerun` off a pull request) passes, and says so; `require-baseline` makes it
fail.

The baseline is found by branch and dataset version only, never by scorers: a pull request can't switch the gate off
by naming a scorer the baseline lacks; that scorer is "not compared", and the check fails closed. So to add a scorer to
`scorers` (or change one's definition, which makes a new scorer):

1. in that one pull request, set `allow-uncompared: true` (other worse verdicts and `agent_error_rate` still fail it),
   and take it out again once it has merged;
2. after the scorer's definition changes on the base branch, run the Action there once (`workflow_dispatch`), so open
   pull requests have a baseline that has it.

## When the check fails

The gate is `formyl eval`'s:

- **fails** when a scorer named in `scorers`, or formyl's built-in `agent_error_rate` (the share of trials whose agent
  failed), is `worse`;
- **fails closed** when it can't judge what was asked: a named scorer not in both runs (a changed scorer is a new
  scorer), a named number or yes/no scorer with no verdict, one with too few cases to tell although the runs share 10
  or more, one with `ok` outputs of this run it has no score of, or no `agent_error_rate` in the comparison.
  `allow-uncompared: true` passes those, each noted;
- **never fails** on `within noise` or `better`; a scorer you didn't name that is `worse` is a note, and so is a worse
  metric of your outputs. A label scorer is compared by its counts.

A verdict is `better` or `worse` when the 95% paired-bootstrap interval excludes zero and the sign test agrees at 5%,
`within noise` otherwise, and `too few` below 10 matched cases. The comment gives each scorer's and metric's verdict as
a word, its change, interval and counts, the cases that changed most for the scorers that matter, and links to both
runs' pages and to the comparison's.

The check also fails when the eval itself can't finish (formyl refused or didn't answer, an unknown dataset or scorer,
values your command wrote that couldn't be sent): the comment and an error annotation say why, with the run's link.

## Pull requests from forks

GitHub gives no secrets to a workflow run by a pull request from a fork, so `api-key` is empty there. The Action then
**passes with a notice**, "no FORMYL api key: pull requests from forks can't read secrets; the eval did not run", also
in the job summary. Run the eval for such a pull request yourself once you have read its code (push its branch to your
repository, say).

An empty `api-key` on any other event fails the check: the secret is missing or misnamed. (Dependabot's pull requests
read Dependabot's secrets: add the key there too.)

**`pull_request_target` is not supported for running a pull request's code.** It runs with your repository's secrets
and a write token; checking out a fork's code there and running it would hand both to whoever opened the pull
request. Use `pull_request`. The Action warns when it sees `pull_request_target`.

## The comment

One comment a project and dataset, found by a hidden first line `<!-- formyl-eval:<project>/<dataset> -->` **and its
author** (the user of a personal token, from `GET /user`; `github-actions[bot]` for the job's token), and edited in
place on each push: a comment by anyone else is never taken, whatever it starts with. It names the commit judged (the
pull request's head). Off a pull request (a push, `workflow_dispatch`) there is no comment: the job summary has the
same text, and the gate applies as on a pull request. Names your team wrote (scorers, runs, cases, outcomes) are
escaped, so they show as written, and can't mention anyone or link an issue. GitHub refuses comments over 65,536 characters: the case tables are left out first,
then the rows that can't fail the check, and the comment says so; the run's page has everything.

## Licence

MIT. The source lives in formyl's repository; this repository holds what is published.
