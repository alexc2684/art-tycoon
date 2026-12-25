# Art Tycoon conversation benchmark

This is an isolated experiment. No game scripts, player saves, deployments or real purchases are modified. The two outcomes that matter are whether a customer makes a credible decision and whether they sound like themselves.

## Review the run

Open [Dialogue benchmark](report/Dialogue%20benchmark.html). The report is self-contained, works offline, and includes the actual turns, discarded attempts, classifier evidence and per-turn latency. [Model scores](report/scores.csv), [all takes](report/conversations.csv), [buyer data](report/buyers.json) and [blind guesses](report/voice-check.csv) are also available in this working copy. Generated files stay local.

| Test | First pass | After one retry |
|---|---:|---:|
| 37 models with profile prompts, six scenes each | 192/222 | 202/222 |
| Same eight shortlisted models with profiles | 37/48 | 38/48 |
| Same eight with the five-layer engine | 23/48 | 26/48 |
| Same eight with revised voice directions | 34/48 | 38/48 |
| 108 return visits, GPT-6 Luna with first engine prompt | 87/108 | 100/108 |
| 108 return visits, GPT-6.2 Sol with revised directions | 92/108 | 97/108 |

Sol and Astra each passed the six revised scenes on their first attempts. Sol took a median 0.95 seconds per answer, Astra 1.83 seconds. The revised engine recovered much of the original conversational fluency while giving the simulation control of spend and availability. It did not outperform the profile baseline overall. These are small, reused development scenarios. The broad buyer runs change the speaker model as well as the directions.

The Sol cohort had 107/108 first takes at or above the realism threshold. The extra safeguard flagged 15 explicit refusals as OVER_BUDGET even though the final response in each was a refusal and no payment was authorized. Raw acceptance counts above include those false rejections. A higher pass count after human review would not resolve the repeated phrasing.

The independent four-way voice check identified 65/108 Sol and 62/108 Luna profiles. The four alternatives were drawn from the same outcome group. The voice descriptions themselves sometimes imply a job or interest. Chance expectation is 27/108. In a separate exploratory edit, 27 sold-out Sol conversations retained their original first three turns. All 27 revised closing lines passed, and complete distinct replies rose from 12 to 27. Eleven still echoed the phrase “leave it there.” The edited turns are not independent conversations.

## Try a conversation

Start [Talk to buyers.command](Talk%20to%20buyers.command) or run `python3 play.py` here. Use the printed loopback URL. Requires Python 3.10+, Node 18+ and Ollama with Gemma 4 12B installed. The optional `--model` parameter accepts a locally installed model from the shortlist. Stop with Control-C.

Choose a buyer, type in your own words, and select what actually happened. For example, with Nia, welcome her, select No. 6, Rear, give her time to look, then show provenance, make an offer and ask for a decision. Money and actions come from the controls. The model cannot authorize a purchase. The sandbox checks numeric wording, retries once on mismatch and keeps a short history in memory. It does not send your conversations to the hosted judges, so the sandbox's live replies are unscored. The local machine is the only host. The optional command-line profile baseline is `python3 try_buyer.py --help`.

## Architecture

- `personas/` contains 28 original buyers and 80 new buyers. `minds.json` adds 108 profiles with personality, motivation, starting emotion and connections. `supporting-cast.json` structures another 24 artists, two assistants and six mail clients. These 32 are not part of the buyer score.
- `mind.cjs` changes readiness, emotions, owner and peer relationships, purchase limits, promised facts, experiences and return timing. The event input is trusted simulation state. A returned decision binds the work, day and price. Settlement checks these facts again. Trial prompts consume the resulting snapshots and earlier messages. The engine scores are designed game variables, not learned purchase probabilities.
- `plans.cjs` fixes the test events. Each buyer reconsiders a previously unfamiliar work after a studio visit. The four cohorts of 27 cover kept promises, withdrawn inventory, unaffordable prices, and broken promises. Cohorts use separate simulated inventories. The actual game's original-sale path remains authoritative. Dynamic taste changes would need a deliberate integration with its compatibility rule before release.
- `node mind.test.cjs` checks deterministic state, serialization, pressure, social influence, price tampering, repeat sales and annual limits. `node compatibility.test.cjs` checks all 96 work records and 28 original buyer identities and runs a transaction against the game's in-memory accounting logic, including a held and retired work.
- `trial.py` runs the first and revised voice conditions. `step.cjs` connects the local playground to the same engine. Messages are untrusted prose, never economic events.

## Measurement

Each shared scenario uses four fixed player turns and four fresh inferences with full prior context. The same six scenes test social continuity, patience versus pressure, documentary proof, budget discipline and a returning client. The model descriptions, player scripts, and rubrics are in `bench.py`, `trial.py`, `judge.py`, and `editor.py`.

The two five-label classifiers use GPT-4.1 and GPT-4.1 mini with reversed grade labels. Equal token bias restricts the label vocabulary. Exponentiate the returned token log probabilities, normalize across the five valid labels and sum the top two grades. If the label mass is under 0.50 the judge asks once more for a single letter. Skill is the mean of the two skill votes. Initial realism votes saturated on many weak answers. We added an independent GPT-5.5 editor pass to every compared transcript. The displayed realism score is the lower of mean realism confidence and the editor's probability of a Y token, conservatively using zero if Y was absent from the reported top candidates.

Accept a conversation when realism is at least 0.80, the structured reviewer reports CLEAR and any engine-controlled monetary wording passes. The currency check requires one literal dollar amount for an offer or purchase and no dollar amount otherwise. It may reject a price echo and cannot catch every number written in words. A separate GPT-5.4 mini classification estimates buying stages and flags role, budget or consistency problems. Six hand-authored controls all received their intended final classification. The scores have no human calibration. Some judges were also contestants. Retrying never overwrites the first take. A second failure is excluded.

Three locally installed text models completed the tests. Muse Glimmer 1.5 requested 17.9 GiB with 17.3 GiB available. A smaller context also failed, and the alternate offload attempt timed out after 90 seconds. Phonon supplies speech only. Both Ollama cloud entries were disabled. The SmolLM cache contained tokenizer files but no model weights. OpenAI coverage includes 34 text endpoints, including specialist variants. Where a dated snapshot resolved to an already measured model it was counted once. Search, audio, image, live media, transcription, moderation and embedding endpoints were outside the text panel.

## Reproduction

From this folder, `python3 report.py` regenerates the report from completed local results and checks coverage. Never put an API key in the repository. Use OPENAI_API_KEY or OPENAI_KEY_FILE in the caller's environment. Only the fixed OpenAI endpoint receives the credential. The following commands use real inference and may incur provider charges. They are intended for an empty run directory. Copy or move prior results aside first to start a fresh experiment. Versions, rate limits and machine load can change results.

```sh
python3 bench.py
python3 remote.py
python3 judge.py controls
python3 editor.py controls
python3 judge.py panel
python3 editor.py score
python3 retry.py
python3 trial.py local
python3 trial.py hosted
python3 trial.py roster
python3 retry.py --mind
python3 guided.py
python3 validation.py
python3 voice_check.py
python3 variation.py
python3 report.py
```

The report's expected sample counts match this experiment. Update them when changing the model inventory or design. Timing records include observed network and inference time, with parallel clients for hosted calls. Recorded tokens omit some preliminary probes and failed calls. They are not a bill.
