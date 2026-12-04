import { speakInterviewText } from "./reception.js";

const interviewers = ["Alex", "Jordan", "Sam"];
const lessonZones = { dsa: 0, design: 1, ai: 2, interview: 3 };

async function panelQuestions(profile) {
  const track = profile.track || (profile.zone === 0 ? "dsa" : "mixed");
  const mixedTracks = /\bAI\b/i.test(profile.role || "")
    ? ["ai", "design", "dsa", "interview"]
    : ["dsa", "design", "interview", "ai"];
  const tracks = track === "mixed" ? mixedTracks : [track];
  const limit = [1, 3, 5].includes(profile.rounds) ? profile.rounds : 3;
  const focus = (profile.focus || "").toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) ?? [];
  const company = (profile.company || "").toLowerCase();
  const results = await Promise.allSettled(
    tracks.map((name) => loadSharedQuestions(name, AbortSignal.timeout(5000)))
  );

  function relevance(question) {
    const text = [question.topic, question.category, question.question].join(" ").toLowerCase();
    const topicMatches = focus.filter((word) => text.includes(word)).length;
    const companyMatch = company && (question.company || "").toLowerCase().split(",")
      .some((tag) => tag.trim() === company);
    return topicMatches * 2 + Number(Boolean(companyMatch));
  }

  const sharedPools = results.map((result) => result.status === "fulfilled"
    ? result.value.sort((a, b) => relevance(b) - relevance(a))
    : []);
  const questions = [];
  const seen = new Set();

  // Cycle between tracks for mixed panels and prevent duplicate prompts where tracks overlap.
  function appendRounds(pools) {
    const queues = pools.map((pool) => pool.slice());
    while (questions.length < limit && queues.some((queue) => queue.length > 0)) {
      for (const queue of queues) {
        while (queue.length > 0) {
          const question = queue.shift();
          const key = question.question.trim().toLowerCase();
          if (seen.has(key)) continue;
          seen.add(key);
          questions.push(question);
          break;
        }
        if (questions.length === limit) return;
      }
    }
  }

  if (profile.difficulty) {
    appendRounds(sharedPools.map((pool) => pool.filter((q) => q.difficulty === profile.difficulty)));
    appendRounds(sharedPools.map((pool) => pool.filter((q) => q.difficulty !== profile.difficulty)));
  } else {
    appendRounds(sharedPools);
  }

  const sharedCount = questions.length;
  if (sharedCount < limit) {
    appendRounds(tracks.map((name) => lessons[lessonZones[name]].map(
      ([topic, question, , reference]) => ({ topic, question, expected_keywords: reference })
    )));
  }

  const notes = [];
  if (questions.length > sharedCount) notes.push("This panel includes built-in CareerVerse questions.");
  if (profile.difficulty && questions.some((q) => q.difficulty !== profile.difficulty)) {
    notes.push(`Some questions use a different difficulty because there weren’t enough ${profile.difficulty} questions in this track.`);
  }
  if (questions.length < limit) notes.push(`There are ${questions.length} questions available for this session.`);
  return { questions, notice: notes.join(" ") };
}

export async function prepareMeeting(panel, profile, onFinish, onExit) {
  const { questions, notice } = await panelQuestions(profile);
  if (!panel.isConnected) return;

  const debrief = profile.feedback === "debrief";
  const speaker = (index) => interviewers[index % interviewers.length];
  const speak = (text) => {
    if (profile.autoSpeak !== false) speakInterviewText(text);
  };
  let round = 0;
  const answers = [];
  const render = () => {
    panel.scrollTop = 0;
    const question = questions[round];
    const reference = question.expected_keywords || "Clarify requirements, explain trade-offs and test an example.";
    panel.innerHTML = `
      <div class="meeting-prompt">
        <div class="meeting-label"></div>
        <h3 id="meeting-question" tabindex="-1"></h3>
        <p class="meeting-notice"></p>
      </div>
      <div class="meeting-content">
        <div class="meeting-tools">
          <button data-act="listen">Listen</button>
          <a class="meeting-practice">Open in NextLevel</a>
        </div>
        <label for="meeting-answer">Your answer</label>
        <textarea id="meeting-answer" placeholder="Explain your approach or write pseudocode"></textarea>
        <div class="meeting-tools">
          <button data-act="review">Submit answer</button>
          <button data-act="hint" class="secondary">Show guidance</button>
          <button data-act="skip" class="secondary">Skip</button>
          <button data-act="next" class="secondary" disabled></button>
        </div>
        <p class="meeting-feedback" role="status"></p>
        <details class="meeting-clarify">
          <summary>Ask a clarification</summary>
          <input aria-label="Clarification for the interviewer" placeholder="What would you like clarified?">
          <button data-act="ask" class="secondary">Ask interviewer</button>
          <p class="meeting-clarification" role="status"></p>
        </details>
        <button data-act="exit" class="secondary">Exit interview</button>
      </div>`;

    const find = (selector) => panel.querySelector(selector);
    const button = (name) => find(`[data-act="${name}"]`);
    const heading = find("h3");
    const feedback = find(".meeting-feedback");
    const answer = find("textarea");
    const nextButton = button("next");
    const practice = find(".meeting-practice");
    find(".meeting-label").textContent =
      [speaker(round), `${round + 1} of ${questions.length}`, question.topic, question.difficulty]
        .filter(Boolean).join(" · ");
    heading.textContent = question.question;
    const note = find(".meeting-notice");
    note.textContent = round === 0 ? notice : "";
    note.hidden = !note.textContent;
    button("hint").hidden = debrief;
    button("listen").hidden = !("speechSynthesis" in window);
    heading.focus({ preventScroll: true });
    if (question.id && !debrief) practice.href = "/practice/" + question.id;
    else practice.hidden = true;
    nextButton.textContent = round === questions.length - 1 ? "Finish interview" : "Next interviewer";

    async function requestCoach(prompt, response, output, clarification = false) {
      output.textContent = clarification ? "Asking the interviewer…" : "Reviewing…";
      try {
        const result = await fetch("api/coach", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            question: prompt,
            reference: [reference, profile.role && `Target practice role: ${profile.role}`,
              profile.company && `Simulated target company: ${profile.company}`].filter(Boolean).join("\n"),
            answer: response,
          }),
          signal: AbortSignal.timeout(100000),
        });
        if (!result.ok) throw new Error("Coach unavailable");
        const review = await result.json();
        output.textContent = debrief && !clarification ? "Answer saved for the debrief." : review.feedback;
        return review;
      } catch {
        const guidance = "Coach unavailable. Reference guidance: " + reference;
        if (clarification) {
          output.textContent = "The interviewer is unavailable. Try asking again.";
        } else {
          output.textContent = debrief ? "Coach unavailable. Your answer is saved for the debrief." : guidance;
        }
        return { score: null, feedback: clarification ? null : guidance };
      }
    }

    const next = () => {
      round++;
      if (round < questions.length) {
        render();
        speak(speaker(round) + ". " + questions[round].question);
        return;
      }

      onFinish(answers);
      panel.scrollTop = 0;
      panel.innerHTML = '<div class="meeting-content"><h3 tabindex="-1">Interview debrief</h3><p role="status"></p><div class="meeting-reviews"></div><button>Return to reception</button></div>';
      const reviewed = answers.filter(({ score }) => score !== null).length;
      find("p").textContent = `${reviewed} of ${questions.length} answers scored. This session is saved on this device.`;
      for (const [index, roundAnswer] of answers.entries()) {
        const detail = document.createElement("details");
        const title = document.createElement("summary");
        const text = document.createElement("p");
        const outcome = roundAnswer.skipped ? "Skipped" : roundAnswer.score === null ? "Review unavailable" : `${roundAnswer.score}/100`;
        title.textContent = `Question ${index + 1} · ${outcome}`;
        text.textContent = roundAnswer.question;
        detail.append(title, text);
        if (roundAnswer.feedback) {
          const review = document.createElement("p");
          review.textContent = roundAnswer.feedback;
          detail.append(review);
        }
        find(".meeting-reviews").append(detail);
      }
      find("h3").focus({ preventScroll: true });
      find("button").onclick = onExit;
      speak("Thank you for your time. Your interview is complete.");
    };

    button("listen").onclick = () => speakInterviewText(question.question);
    button("hint").onclick = () => { feedback.textContent = reference; };
    button("exit").onclick = onExit;
    button("review").onclick = async (event) => {
      const response = answer.value.trim();
      if (!response) {
        feedback.textContent = "Enter an answer to submit it for review.";
        answer.focus();
        return;
      }
      const currentRound = round;
      const reviewButton = event.currentTarget;
      reviewButton.disabled = button("skip").disabled = nextButton.disabled = true;
      const review = await requestCoach(question.question, response, feedback);
      if (!reviewButton.isConnected) return;
      answers[currentRound] = { questionId: question.id, question: question.question, answer: response, ...review };
      reviewButton.disabled = button("skip").disabled = nextButton.disabled = false;
    };
    button("ask").onclick = async (event) => {
      const input = find("input");
      if (!input.value.trim()) return;
      const askButton = event.currentTarget;
      askButton.disabled = true;
      await requestCoach("Clarify this interview question without solving it: " + question.question,
        input.value.trim(), find(".meeting-clarification"), true);
      askButton.disabled = false;
    };
    button("skip").onclick = () => {
      answers[round] = { questionId: question.id, question: question.question, skipped: true, score: null };
      next();
    };
    nextButton.onclick = next;
  };

  render();
  speak("Welcome to your panel interview. " + speaker(0) + ". " + questions[0].question);
}
