# CareerVerse

CareerVerse is NextLevel's Three.js city. Its scenes, lessons, browser Python sandbox and temple artwork tools live under `public/`. `CareerVerse.zip` contains the original source export.

## Run locally

Set up the [NextLevel backend and frontend](../voice-learning-ai/README.md). From the repository root:

```sh
npm ci --prefix CareerVerse
./CareerVerse/startup.SH
```

Open <http://localhost:3000/careerverse>. The same NextLevel app serves the city, [DSA Practice](http://localhost:3000/practice), [voice interview setup](http://localhost:3000/dashboard) and [Sessions](http://localhost:3000/sessions). Choose **CareerVerse** in NextLevel's navigation to enter the city. The city keeps the NextLevel desktop toolbar and phone tab bar in view. The city uses NextLevel's FastAPI backend, question bank and model client.

The launcher prints the city URL on its last line and reports where it stores the full startup log. The root `./start.sh` also serves the city as part of NextLevel.

## Data and local configuration

- CareerVerse XP, notes and activity history use browser local storage. Imported shrine artwork uses IndexedDB. The new city lives on the same browser origin as NextLevel. To access city data saved on the previous `http://127.0.0.1:3001` origin, run `./CareerVerse/startup.SH --careerverse-only` and use the same browser profile. The legacy launcher prints that URL.
- NextLevel's practice progress and voice interview history use its existing database.
- `CAREERVERSE_MODEL` optionally selects the model used by the city coach. It defaults to NextLevel's configured model.
- `CAREERVERSE_PORT`, `CAREERVERSE_NEXTLEVEL_URL` and `CAREERVERSE_PYTHON` apply to the legacy launcher only.

The city requires a WebGL-capable browser. Three.js, Pyodide and JSZip are installed by npm and served locally. Browser speech uses the device's available voices. The shrine artwork import accepts the original developer pack.

## Shared practice

DSA Arena, Design Lab, AI Academy, and Interview HQ can browse questions from the NextLevel database. The 3D panel offers DSA, design, applied AI, engineering and behavioral, and mixed tracks. Shared questions open their matching NextLevel workspace by ID. Local panel answers remain in CareerVerse's browser history, while work submitted from a NextLevel screen uses NextLevel's existing progress system.

On first startup, NextLevel imports the 70 original prompts in [careerverse_practice.csv](../voice-learning-ai/data/question_banks/careerverse_practice.csv). The import preserves existing questions and does not re-create rows you later delete. The prompts include reference guidance and cover the existing daily practice categories.

Curriculum references:

- Data structures, graph search, complexity, and dynamic programming. [MIT Introduction to Algorithms](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/)
- Distributed failure, retries, idempotency, and operational measures. [AWS Well-Architected Framework](https://docs.aws.amazon.com/wellarchitected/latest/framework/rel05-bp03.html) and [Google SRE](https://sre.google/sre-book/monitoring-distributed-systems/)
- Classification thresholds, evaluation, and leakage. [Google Machine Learning Crash Course](https://developers.google.com/machine-learning/crash-course/) and [scikit-learn common pitfalls](https://scikit-learn.org/stable/common_pitfalls.html)
- Python collections and the skills assessed in technical interviews. [Python collections](https://docs.python.org/3/library/collections.html) and [Microsoft technical interviewing](https://careers.microsoft.com/v2/global/en/hiring-tips/technical-interviewing.html)
