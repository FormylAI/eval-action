# formyl eval: the GitHub Action

Runs your agent over a [formyl](https://formyl.ai) dataset on each pull request, compares the run with a baseline,
comments the verdicts on the pull request, and posts a status, `formyl`, on its head commit: green, gray or red, with
its report beside it, the check `formyl / report`. It's red on a real regression, or when a quality limit you set isn't
proven. When there's nothing to compare against, it's gray: it says so rather than passing.

It runs your command as `formyl eval` does (the same engine, bundled: nothing is fetched from a registry in your CI),
and applies the same gate and the same `.formyl/policy.yml`.

The workflow is two files. The first runs the eval:

```yaml
# .github/workflows/eval.yml
name: eval

on:
  pull_request:
    types: [opened, synchronize, reopened]
  push:
    branches: [main] # keeps a fresh baseline on the default branch
  merge_group: # a merge queue's formyl status (below)

permissions:
  contents: read # the checkout, and the base commit's .formyl/policy.yml
  pull-requests: write # the comment, and the formyl: accept label
  checks: write # the report, the formyl / report check
  statuses: write # the formyl status, the one to require

# A new push to a pull request cancels its eval still running (that run stays running in formyl, unfinished).
concurrency:
  group: ${{ github.workflow }}-formyl-eval-${{ github.event.pull_request.number || github.ref }}
  cancel-in-progress: true

jobs:
  eval: # not formyl: that's the status's name
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      # A merge queue's run evaluates nothing, so the setup is skipped there.
      - uses: actions/setup-node@v5
        if: github.event_name != 'merge_group'
        with:
          node-version: 24
      - run: npm ci
        if: github.event_name != 'merge_group'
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

The second handles the `formyl: accept` label (below):

```yaml
# .github/workflows/eval-label.yml
name: eval-label

on:
  pull_request:
    types: [labeled, unlabeled]

permissions:
  contents: read
  pull-requests: write
  checks: write
  statuses: write

# Each label has a group of its own: another label's run can't replace a formyl: accept run waiting its turn. A label's
# run never cancels one in progress; a newer event for the same label replaces one still waiting. A label's run that
# waits behind one of the same label reads the labels when it starts, so it decides by the labels as they are, not by
# its own event.
concurrency:
  group: ${{ github.workflow }}-formyl-eval-${{ github.event.pull_request.number }}-${{ format('label-{0}', github.event.label.name) }}
  cancel-in-progress: false

jobs:
  label:
    runs-on: ubuntu-latest
    steps:
      # The label's run reads the pull request's .formyl/policy.yml from the checkout.
      - uses: actions/checkout@v5
      # The same inputs as the eval job's: this run decides again on that job's runs.
      - uses: FormylAI/eval-action@v0
        with:
          project: support
          dataset: refunds
          command: node agent.ts
          scorers: |
            accuracy
            tone
          api-key: ${{ secrets.FORMYL_API_KEY }}
```

The label's job runs nothing, so it needs no setup and none of your agent's keys. **Its inputs must match the eval
job's** (`project`, `dataset`, `scorers`, `check-name` and the rest): it decides again on the runs that job made, as
that job would decide. Keep `actions/checkout`: without a checkout the label's run refuses, and leaves the status as it
is.

**Why label events have their own file.** In the eval's workflow, every label added or removed (any label, not only
formyl's) would start a new run of it on the same commit, paying for its setup for nothing. The required status
doesn't depend on this. But GitHub drops a check run made by a workflow that runs again on the same commit, so the
report, `formyl / report`, would vanish from the pull request's checks until the next push.

Pin the Action to a full commit SHA if your rules ask for it; `v0` moves to each `0.x.y` release.

**Skipping setup in the merge queue.** A merge queue's run evaluates nothing: the Action only posts its status (see
[Merge queues](#merge-queues)). So give each expensive step before it (installing, building, starting services) this
`if:`:

```yaml
if: github.event_name != 'merge_group'
```

## Permissions

The Action writes with `github-token`, the job's `GITHUB_TOKEN` by default. The workflow's `permissions` give it:

| Permission | What it's for | Without it |
| --- | --- | --- |
| `contents: read` | `actions/checkout`; the base commit's `.formyl/policy.yml`, read through GitHub's API; the base branch's required checks | in a private repository the checkout fails and nothing is posted (a required `formyl` waits). Where the checkout still works, `formyl` is red: `Failed: can't read .formyl/policy.yml at the base commit (github-token needs contents: read)` |
| `pull-requests: write` | the comment; the pull request's labels, and who added one; making the `formyl: accept` label | the Action warns, and the job summary has the comparison. With no comment, the label has nothing to decide on |
| `statuses: write` | the `formyl` status, the one to require | the Action warns (`formyl can't post its status: the token needs statuses: write (the job's permissions)`), and a required `formyl` waits |
| `checks: write` | the report, the `formyl / report` check | the Action warns (`formyl can't post its check: give the workflow checks: write`); the status is still posted, its link going to formyl's run |

**`github-token` must be the default, the workflow's own token.** No other token works: a personal token can't post the
report (GitHub lets only apps post a check run), and another app's token comments as its own bot, which the Action
doesn't find again, so each run adds a comment and the accept label can't decide. (A bot that *adds the label* is another matter: see
[Accepting a result](#accepting-a-result-the-formyl-accept-label).)

## Green, gray and red

formyl's result is one of three colours. Each means one thing. You require the status `formyl`; you read the report,
the check `formyl / report`:

| Colour | The status `formyl` (required) | The report `formyl / report` | Merge | When |
| --- | --- | --- | --- | --- |
| Green | `success` | `success` | allowed | every limit proven, no regression, nothing formyl couldn't judge; or no limits set and the gate passes |
| Gray | `success`, its description starting `Gray:` | `neutral` | allowed | merge allowed, **not proven**: no baseline to compare against ("Limits not tested"); accepted by the label ("Accepted by @login, not proven"); passed by an exception in the policy file; a failure let pass by the policy file's `mode: warn`; or a limit on a score with no known range, within its 95% interval (`Passed: limits passed, not proven`) |
| Red | `failure` | `failure` | blocked | a limit not proven, a real regression, or something formyl couldn't judge |
| Error | `error` | `failure` | blocked | the eval didn't finish: formyl refused or didn't answer, scores came late, an unknown dataset or scorer, or an empty `api-key` |

- **The status's description says the outcome**, the report's title: `Passed: inconclusive`, `Failed: limit not
  proven`, `Gray: Accepted by @login, not proven`. Gray says `Gray:` first, so a reader of the required checks can tell
  it from green. Its link opens the report.
- **A person moves red to gray, never to green.** The label and the policy file's exceptions give gray.
- **The job's own result mirrors the colour:** it fails when `formyl` is red or an error, and succeeds when it's green
  or gray.
- **An eval that can't finish is an error**, not red: formyl refused or didn't answer, scores came late, an unknown
  dataset or scorer, or an empty `api-key`. The status's state is `error`, which blocks the merge as `failure` does; the
  report's conclusion is `failure` (a check run has no error state), its title `Failed: the eval did not finish`, and
  the comment's heading says ERROR.
- **An error in `.formyl/policy.yml` is red** (`failure`): the file is yours to fix.

## Requiring formyl

Require the status `formyl` in branch protection or a ruleset. Its source is GitHub Actions (the job's token posts it);
"any source" works too. Don't require the job: it passes on gray and fails on red, as the status does, but only the
status and the report say gray. When the base branch requires other checks and not `formyl`, the comment says so:
`` `formyl` isn't a required check on `main`: require it in branch protection. ``

- **Don't require `formyl / report`.** The check run is the report. GitHub drops a check run from branch protection
  when a workflow runs again on the same commit (a closed and reopened pull request, say): a required `formyl / report`
  then reads as expected, not passed, and blocks the merge until the next push. A commit status has no such tie, so
  `formyl` stays counted.
- **Don't name a job `formyl`.** GitHub names a job's check after the job, and a check named like the status must pass
  too.

A fork's pull request never gets the status or the report: GitHub gives its workflow a read-only token, which can't
post them (see [Pull requests from forks](#pull-requests-from-forks)). Teams that take fork PRs shouldn't require
`formyl`; if they do, a ruleset's bypass list lets maintainers merge a fork's PR after reading formyl's comment.

### Merge queues

If the repository has a merge queue, keep `merge_group:` in the eval workflow's `on:`. In the merge queue the Action
doesn't run the eval: it posts the status `formyl` `success`, "Judged on the pull request", and the report gray. The
pull request's own status decides who gets in: GitHub admits a pull request to the queue only once its required checks
pass, so red keeps it out, and green or gray (an accepted red included) lets it in. Without `merge_group` in `on:`, a
required `formyl` never arrives in the queue, and the queue waits for it.

## Quality limits: `.formyl/policy.yml`

A quality limit is the most you'll accept losing on a scorer or a metric: "this change costs at most 2 points of
accuracy". The check is green only when the evidence shows the loss is smaller, allowing for a failure the run's cases
didn't happen to show. A limit is proven when the limit bound, which allows for one more case at the worst value the
score allows, has its worst end inside it, over at least 10 cases. A range, a limit with a second end (`max_gain` or
`max_decrease`), says how much a score may move either way, and is proven when both ends of the bound are inside it.
Anything else, an inconclusive result included, is **limit not proven** (**range not proven** on a range's line), and
the check is red.

A score with a known range is a yes/no scorer, a number scorer with a scale, or `agent_error_rate`. A limit on any other
score (a number scorer without a scale, or a metric such as latency) can't be proven: one case could be worse by any
amount. Within its 95% interval it passes gray, `PASSED, NOT PROVEN`, the report neutral, and nothing is recorded;
outside it, it's red. A scorer's verdict leaves out cases where the agent failed every trial, so set a limit on
`agent_error_rate` beside your quality limits. The [guide](https://formyl.ai/docs/evaluations.md) says why a line's
`At worst` can be further out than the comparison's interval, what `could miss a failure on 1 case in 109` means, and
how to give an upload or human scorer a scale (a new scorer, with a new history).

Limits live in `.formyl/policy.yml`, at the repository's root. Only that file is read: a `.formyl/policy.yml` in a
subdirectory isn't.

```yaml
version: 1
mode: enforce # or warn: what fails is a warning, and the check is gray
limits:
  - scorer: accuracy # a scorer's name or ID
    max_loss: 0.02 # in the score's own units: 2 points of a yes/no scorer
  - metric: agent_error_rate # the share of trials the agent failed; it has a known range, so it can be proven
    max_increase: 0.01
  - metric: latency_ms # an output metric; one where lower is better takes max_increase
    max_increase: 200 # no known range: passes gray at best, never proven
  - metric: output_tokens # a range: both ends inside it (gray at best here, as a metric)
    max_increase: 40
    max_decrease: 40 # beside max_increase; max_gain goes beside max_loss
  - metric: latency_ms # a share past a threshold (public API 1.63.0): it can be proven, a mean can't
    over: 5000 # or under; a finite number in the metric's units, strictly past it
    max_increase: 0.02 # 2 points more cases over 5000; below 1
exceptions:
  - scorer: tone
    allow: worse # not_proven, worse or missing: what it lets pass
    reason: The tone judge is noisy until its new rubric ships.
    expires: 2027-01-15 # at most 90 days after the day you add it
```

Each limited score gets a line in the comment:

```
accuracy: within your limit. At worst −1.8 points against a limit of −2 (estimate −0.5, 600 cases).
accuracy: limit not proven. At worst −2.2 points against a limit of −2 (estimate −0.5, 400 cases). 400 cases could miss a failure on 1 case in 109. About 560 to 720 cases would likely prove this, about $22.2 to $30 for both runs.
```

- **How many cases would prove it.** When a limit isn't proven but the estimate itself is inside it, the line says how
  many cases would likely prove it, and what that run would cost (for a range, both ends at once; `…keeps the range
  unproven.` in the sentence below). When the dataset already has enough cases at the
  run's trials a case, it doesn't advise running the same experiment again: `The dataset already has enough cases;
  this run's difference is what keeps the limit unproven.` When the dataset's cases would do at more trials a case,
  it's the candidate run again over the same cases (`The dataset's 420 cases would likely prove this at 4 trials a
  case, about $18.5 to $23.5 for the candidate run.`), and main's baseline is reused. When the candidate alone
  wouldn't do, formyl asks for both runs: if the dataset's cases would do with both run again at more trials, the
  line names them and the trials a case, `for both runs`. When no number of trials up to 10 would do, cases must
  be added: a new dataset version, which main's baseline isn't on, so it's both runs (`About 180 to 260 cases would
  likely prove this, about $40 to $55 for both runs.`). formyl asks api
  with this comparison as the pilot, the policy file's limit (and a range's second end), no change assumed and 80% power. It's advice: it never
  changes the check. When api can't estimate it within 10 seconds a call, the line ends `More cases would narrow
  this.` See [Evaluations](https://formyl.ai/docs/evaluations.md) for every form of the line.
- **Which file applies.** The limits and the mode come from the pull request's base commit, so a pull request can't
  loosen its own bar. The exceptions come from the pull request's own file, reviewed in its diff as a lint suppression
  is. A pull request that changes the limits or the mode gets a note: `This changes .formyl/policy.yml's limits; they
  apply after merge.` On a push, the checkout's file gives all three.
- **Exceptions** each name one scorer or metric, what they let pass, a reason, and an expiry at most 90 days ahead. An
  exception is in force through the end of its `expires` day, UTC. An expired one fails the check, naming its line. One
  that let nothing pass gets a warning, so dead entries get cleaned up. A result passed by an exception is gray, not
  green.
- **The inputs never relax a limit.** A limited scorer is judged whether `scorers` names it or not, and
  `allow-uncompared` doesn't pass an unproven limit.
- **An error in the file** (an unknown key, a bad value, a limit on a scorer neither run has) fails the check, naming
  the line. Nothing is skipped.
- **Without the file,** nothing changes but the check itself, and no baseline is gray.

`.formyl/` also holds `formyl eval`'s score journal, in `.formyl/runs/`. Ignore `.formyl/runs/` in git, not
`.formyl/`, or git won't see the policy file.

The file's keys, and the part of YAML it reads: [Evaluations](https://formyl.ai/docs/evaluations.md).

## Stopping early: `budget`

With limits in `.formyl/policy.yml` and a baseline, the `budget` input stops the run as soon as its answer is clear, never running
more cases than the budget. The run is compared with its baseline after each quarter of the budget (at 100, 200, 300
and 400 cases for 400), and stops green once every limit is proven, or red once a named or limited score, or
`agent_error_rate`, is clearly worse; otherwise it runs on. Looking four times would make a limit easier to prove by
chance, so the three early looks judge at 99.73% instead of 95%, and the last at 95.24%: the Haybittle–Peto rule
(Haybittle, 1971; Peto et al., 1976), on the limit bound. A stopped run's check is that look's, and its lines say so:

```
accuracy: within your limit, stopped early at 200 of 400 cases. At worst −4.1 points against a limit of −6.5, on the limit bound at 99.7%, stricter because it stopped early.
```

- A named scorer without a limit, or a limit on a score with no known range, lets a run stop only red: it runs to its
  budget otherwise, and says why once.
- The budget is cut to the dataset (150 cases and a budget of 400 is a budget of 150). A dataset under 40 cases runs
  whole, as without it.
- Without a limit to stop on, the check is red before anything runs: `budget needs a limit in .formyl/policy.yml to stop on.`
- The Action never resumes a run: running the job again starts a new one.
- Each look waits for formyl's check and judge scores of the cases run so far, which are scored as they're written: a
  run cut off and never finished has had its written outputs scored and its judge calls paid for all the same.

On a pull request the base commit's limits decide, as for the check, and each look compares with the run of `main` the first look found.

## Accepting a result: the `formyl: accept` label

Adding the label `formyl: accept` to a pull request turns red gray: the status `formyl` becomes `success`, `Gray:
Accepted by @login, not proven`, and the report neutral. A red comment ends with how: `To accept this anyway, add the
label formyl: accept.` The Action makes the label the first time a result can be accepted; when its token may not, the
comment says to create it.

- **It runs nothing.** The label's run (`eval-label.yml`) decides from the check's record: the comparison, policy and
  limits the check decided on, so it accepts what the check showed. When there's no usable record, it decides again
  on the same baseline and candidate runs the eval used. Either way it updates the status, the report and the
  comment, and the agent and the judges don't run again.
- **It stays in force.** While the label is on, each later commit is evaluated as usual, and a red result is accepted
  the same way.
- **Removing it** turns the head commit's status red again (`failure`).
- **It's on the record.** The acceptance is recorded on the run: who added the label, when, the pull request and its
  head commit, and what failed. The run's page on formyl's console shows it as accepted, not proven.
- **Who can accept:** anyone GitHub lets label the pull request (triage access or more).
- **Any other label** changes nothing: its run leaves the status and the report as they were, and passes.

What it can't do:

- **It can't accept an error in the policy file,** nor a base commit's file formyl couldn't read. Fix the file, or the
  permissions. Nor can it accept an eval that didn't finish: there's no result to accept.
- **A label added with a workflow's `GITHUB_TOKEN` starts no workflow run** (GitHub's rule), so it takes effect only at
  the next push. A bot that adds the label needs a personal access token or an app's token to add it with. That's the
  bot's own token; the Action's `github-token` stays the default.
- **A label on a commit not yet evaluated** fails its own run with `no evaluation of this commit yet`, and leaves the
  status as it is. The eval of that commit reads the labels before it posts the status, so the label still counts.

## Two datasets

Give each dataset its own job, and each job its own `check-name`, so one doesn't overwrite the other's status:

```yaml
# .github/workflows/eval.yml
jobs:
  eval-refunds:
    runs-on: ubuntu-latest
    steps:
      # … the same steps as above, then:
      - uses: FormylAI/eval-action@v0
        with:
          project: support
          dataset: refunds
          command: node agent.ts
          scorers: accuracy
          check-name: formyl / refunds
          api-key: ${{ secrets.FORMYL_API_KEY }}
  eval-billing:
    runs-on: ubuntu-latest
    steps:
      # … the same steps as above, then:
      - uses: FormylAI/eval-action@v0
        with:
          project: support
          dataset: billing
          command: node agent.ts
          scorers: accuracy
          check-name: formyl / billing
          api-key: ${{ secrets.FORMYL_API_KEY }}
```

Each also needs its own job in `eval-label.yml`, with the same inputs:

```yaml
# .github/workflows/eval-label.yml
jobs:
  label-refunds:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - uses: FormylAI/eval-action@v0
        with:
          project: support
          dataset: refunds
          command: node agent.ts
          scorers: accuracy
          check-name: formyl / refunds
          api-key: ${{ secrets.FORMYL_API_KEY }}
  label-billing:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - uses: FormylAI/eval-action@v0
        with:
          project: support
          dataset: billing
          command: node agent.ts
          scorers: accuracy
          check-name: formyl / billing
          api-key: ${{ secrets.FORMYL_API_KEY }}
```

Each `check-name` gets its own status, report (`formyl / refunds / report`) and comment on the pull request. Require
each status. The one `formyl: accept` label accepts every red result of the pull request: each label job updates its
own.

## Inputs

| Input | Default | What it is |
| --- | --- | --- |
| `project` | (required) | The formyl project's slug. |
| `dataset` | (required) | The dataset by name or ID, `name@version` for a version (the newest otherwise). |
| `command` | (required) | The command that runs your agent on one case (below). |
| `api-key` | (required) | A formyl API key with the `read` and `write` scopes, from a secret. `FORMYL_API_KEY` in the step's `env` works too. |
| `scorers` | none | The run's scorers, by name or ID, one a line or separated by commas: your own, formyl's checks, or judges (below). A `worse` verdict for one fails the check. A scorer limited in `.formyl/policy.yml` is judged whether it's named here or not. |
| `trials` | `1` | How many times each case is run. |
| `budget` | none | Stop early when the answer is clear, never running more than this many cases (40 to 1,000,000). It needs a limit in `.formyl/policy.yml` (below). |
| `baseline` | `main` | `main` or `rerun` (below). |
| `require-baseline` | `false` | Fail when there is no baseline to compare with (without it, the check is gray). |
| `allow-uncompared` | `false` | Pass, with a note, a named scorer the gate can't judge (below). Never a limited one. |
| `base-setup` | none | With `baseline: rerun`, a command run once in the base commit's tree before its run (`npm ci`, say). |
| `concurrency` | `4` | Commands run at once. |
| `timeout` | `300s` | A command running longer is stopped; its output is an error. |
| `scores-timeout` | `10m` | How long to wait for formyl's own check and judge scores of a run before comparing. |
| `github-token` | `${{ github.token }}` | The token the comment, the status and the report are written with, the labels and the base's `.formyl/policy.yml` read with, and the label made with (see Permissions). |
| `github-api-url` | `${{ github.api_url }}` | GitHub's REST API. |
| `check-name` | `formyl` | The name of the status the Action posts on the pull request's head commit, the one to require; its report is the check `<check-name> / report`. At most 91 characters. Give each job that runs the Action its own (see Two datasets). |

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
base commit too, doubling it on every push. What they cost is the run's `judgeCost` (`GET /v1/runs/{runId}`, and each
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
| `gate-failed` | `true` when the check is red for what formyl found or for the policy file, else `false` (also `false` when the only failure is values that couldn't be sent). |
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

The Action records the run's environment, as `formyl eval` does: the OS, CPUs, runtime, concurrency, trials and a hash
of the host name with the workspace (the host name is never sent). A `FORMYL_ENV_<NAME>` variable in the step's `env`
adds a setting of your own: `env: FORMYL_ENV_GPU: mi350x` records `gpu: mi350x` with the run, to be compared with
another run's. When the candidate's settings differ from the baseline's, the comparison prints a warning: your own keys
and `concurrency` warn, and nothing changes the verdict.

## The baseline

- **`baseline: main`** (the default): on a pull request, the newest finished run of the same dataset version on
  **the branch the pull request merges into** (its base branch: `main` for most); off a pull request, on the
  repository's default branch, as `formyl eval --baseline main` finds it. Run the Action on pushes to those branches
  too (or on a schedule), so there is a fresh one. The comment gives its age, with a warning when it is over 7 days
  old. A pull request's own run is recorded on its head branch, and never on its base branch or the default branch
  (a pull request from a fork, or from the default branch into another, is recorded with no branch), so it never
  becomes another pull request's baseline. The two runs were made separately, so every `baseline: main` comment that
  compares now carries the line "The order wasn't controlled: the runs were made separately."
- **`baseline: rerun`**: the Action takes the pull request's base commit (the merge commit's first parent when the
  checkout is the merge commit, as `actions/checkout` leaves a pull request: the base this run was tested against;
  else the event's base SHA), fetches it if needed, checks it out in a work tree of its own (with no git hooks),
  runs `base-setup` there if you give one, then runs the base and the change interleaved in one pass, the same
  command over the same dataset version and scorers (the base as a run named `base-<sha7>`), alternating which goes
  first case by case, and compares the two. An earlier `base-<sha7>` run is never reused, so every push costs both
  runs, and it needs no run on the base branch. The comparison says whether the order mattered.
  In a private repository, `actions/checkout` must keep its credentials (`persist-credentials`, its default) so the
  base commit can be fetched. The base run is recorded at its commit with no branch, so it never becomes a `main`
  baseline. Off a pull request there is no base to run: no baseline.

No baseline (none on the branch yet, or `rerun` off a pull request) is gray: the pull request can merge, and the
comment says nothing was compared. With limits set, it says `Limits not tested: there's no baseline of this dataset
version yet.` `require-baseline` makes it red. Under `baseline: main` the comment also names the base branch's newest
run of another version of the dataset, if there is one, and says what to do: a run of another version is named, never
compared. That covers the first pull request after setup, and the one that changes the dataset's version; once it
merges, the base branch's run is the new baseline.

The baseline is found by branch and dataset version only, never by scorers: a pull request can't switch the gate off
by naming a scorer the baseline lacks; that scorer is "not compared", and the check fails closed. So to add a scorer to
`scorers` (or change one's definition, which makes a new scorer):

1. in that one pull request, set `allow-uncompared: true` (other worse verdicts and `agent_error_rate` still fail it),
   and take it out again once it has merged;
2. after the scorer's definition changes on the base branch, run the Action there once (`workflow_dispatch`), so open
   pull requests have a baseline that has it.

## When the check is red

The gate is `formyl eval`'s:

- **fails** when a scorer named in `scorers`, or formyl's built-in `agent_error_rate` (the share of trials whose agent
  failed), is `worse`;
- **fails closed** when it can't judge what was asked: a named scorer not in both runs (a changed scorer is a new
  scorer), a named number or yes/no scorer with no verdict, one with too few cases to tell although the runs share 10
  or more, one with `ok` outputs of this run it has no score of, or no `agent_error_rate` in the comparison.
  `allow-uncompared: true` passes those, each noted;
- **never fails** on `within noise` or `better`; a scorer you didn't name that is `worse` is a note, and so is a worse
  metric of your outputs. A label scorer is compared by its counts.

With `.formyl/policy.yml`, a limited scorer counts as named, and a limit not proven is red too (see Quality limits).

A verdict is `better` or `worse` when the 95% paired-bootstrap interval excludes zero and the sign test agrees at 5%,
`within noise` otherwise, and `too few` below 10 matched cases. `Within noise` names the check that held it back, in
parentheses: `(interval)` when the interval includes zero, `(sign test)` when the sign test doesn't agree, or
`(both checks)`; its note gives the trials a case too. The comment gives each scorer's and metric's verdict as
a word, its change, interval and counts, the cases that changed most for the scorers that matter, and links to both
runs' pages and to the comparison's.

**What the comment says first.** Its title gives the colour, PASSED (green), PASSED, NOT PROVEN (gray) or FAILED
(red), then the outcome; or ERROR: the eval did not finish (the status's state `error`), or SKIPPED (a fork's pull
request: in the job summary, nothing compared). Its first line says it in words: whether formyl compared the run with a
baseline, what it found, and why the check passed or failed.

- **Regression**: a scorer named in `scorers`, or `agent_error_rate`, is worse, by more than noise. The check fails.
- **Not judged**: compared, but a named scorer couldn't be judged (above). The check fails closed, unless
  `allow-uncompared`.
- **Limit not proven**: compared, but a limit's worst end, or either end of a range, is outside it, or there were too
  few cases to prove it. The check fails.
- **Limits proven**: compared, and every limit and range is proven. Passes.
- **Low coverage**: compared, but too few cases to tell: fewer than 10 matched cases (passes), or 10 or more matched
  and fewer than 10 usable pairs, the rest missing or errored (fails closed, unless `allow-uncompared`).
- **Inconclusive**: compared, but a named scorer is within noise (or is a label scorer, with no verdict). Passes.
- **Improved**: compared, and every named scorer is better. Passes.
- **No baseline**: nothing to compare against, so nothing was compared. Gray, unless `require-baseline`.
- **Skipped**: the eval didn't run, so nothing was compared (a pull request from a fork, below).

A pass that couldn't tell (inconclusive, low coverage, no baseline, skipped) is no proof of no change, and says so.
Under it, **Evidence** lists each named scorer and `agent_error_rate`: its verdict, the matched cases and the usable
pairs (matched cases with a usable score in both runs), and its missing or errored scores; then, when there are any,
the cases in one run only, the agent's failed trials and an unfinished run. With no scorer named, `agent_error_rate` is
what the check judges.

The status is `error` when the eval itself can't finish (formyl refused or didn't answer, scores came late, an unknown
dataset or scorer, or an empty `api-key`). The check is red for values your command wrote that couldn't be sent, and
for an error in `.formyl/policy.yml`: the comment and an error annotation say why, with the run's link. A red comment
the label can accept ends with how to accept it.

## Pull requests from forks

GitHub gives no secrets to a workflow run by a pull request from a fork, so `api-key` is empty there. The Action then
**passes with a notice**, "no FORMYL api key: pull requests from forks can't read secrets; the eval did not run", and
its job summary says **Skipped**: nothing was compared. Run the eval for such a pull request yourself once you have
read its code (push its branch to your repository, say).

A fork's pull request never gets the `formyl` status or its report, with or without a key: GitHub gives its workflow
a read-only token, which can't post them. Label events on it do nothing. Teams that take fork PRs shouldn't require
`formyl`; if they do, a ruleset's bypass list lets maintainers merge a fork's PR after reading formyl's comment.

An empty `api-key` on any other event makes `formyl` an error (state `error`): the secret is missing or misnamed.
(Dependabot's pull requests read Dependabot's secrets: add the key there too.)

**`pull_request_target` is not supported for running a pull request's code.** It runs with your repository's secrets
and a write token; checking out a fork's code there and running it would hand both to whoever opened the pull
request. Use `pull_request`. The Action warns when it sees `pull_request_target`.

## The comment

One comment a project, dataset and check name, found by a hidden first line `<!-- formyl-eval:<project>/<dataset> -->`
(with `?check=<name>` added for a `check-name` other than `formyl`) **and its author** (`github-actions[bot]`, the
workflow's own token), and edited in place on each push: a comment by anyone else is never taken, whatever it starts
with. It names the commit judged (the pull request's head). Its hidden second line records the baseline and candidate
runs that commit's result used, signed with the API key, for the label to decide again on: an edited line is refused. Off
a pull request (a push, `workflow_dispatch`) there is no comment: the job summary has the same text, and the gate
applies as on a pull request. Names your team wrote (scorers, runs, cases, outcomes) are escaped, so they show as
written, and can't mention anyone or link an issue. GitHub refuses comments over 65,536 characters: the case tables are
left out first, then the rows that can't fail the check, and the comment says so; the run's page has everything. The
report's summary is the same text, within GitHub's limit for a check's summary. For a metric declared a ratio, plain
text under the table gives each run's total (the sum of the numerator over the sum of the denominator) and how it
changed: a figure for reading, never bold, never a verdict, and it can't fail the check.

## Licence

MIT. The source lives in formyl's repository; this repository holds what is published.
