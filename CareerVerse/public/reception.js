const tracks = [
  ["mixed", "Mixed panel"],
  ["dsa", "Data structures and algorithms"],
  ["design", "System design"],
  ["ai", "Applied AI and computer vision"],
  ["interview", "Engineering and behavioral"],
];

export function speakInterviewText(text) {
  if (!("speechSynthesis" in window)) return;
  speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "en-US";
  speechSynthesis.speak(utterance);
}

export function defaultInterviewProfile(zone) {
  return {
    zone,
    role: "Software Engineer",
    company: "",
    track: zone === 0 ? "dsa" : "mixed",
    difficulty: "",
    rounds: 3,
    focus: "",
    feedback: "immediate",
    autoSpeak: true,
  };
}

export function openInterviewReception({ zone, previous, onStart, onTraining }) {
  const trigger = document.activeElement;
  const dialog = document.createElement("dialog");
  dialog.className = "interview-reception";
  dialog.setAttribute("aria-labelledby", "reception-title");
  dialog.innerHTML = `
    <div class="reception-header">
      <div>
        <p class="reception-progress"></p>
        <h2 id="reception-title">Interview reception</h2>
      </div>
      <button type="button" class="secondary" data-cancel aria-label="Close interview setup">Close</button>
    </div>
    <form class="reception-form">
      <div class="reception-question">
        <p tabindex="-1" id="reception-question"></p>
        <button type="button" class="secondary" data-listen>Listen</button>
      </div>

      <fieldset data-step aria-labelledby="reception-question">
        <label for="reception-role">Target role</label>
        <input name="role" id="reception-role" list="reception-roles" maxlength="100" required>
        <datalist id="reception-roles">
          <option value="Software Engineer"><option value="Senior Software Engineer">
          <option value="Applied AI Engineer"><option value="General DSA practice">
        </datalist>
        <label for="reception-company">Target company (optional)</label>
        <input name="company" id="reception-company" maxlength="80" placeholder="General practice">
      </fieldset>

      <fieldset data-step aria-labelledby="reception-question" hidden>
        <label for="reception-track">Practice track</label>
        <select name="track" id="reception-track"></select>
        <div class="reception-fields">
          <div>
            <label for="reception-difficulty">Difficulty</label>
            <select name="difficulty" id="reception-difficulty">
              <option value="">Any difficulty</option><option>Easy</option><option>Medium</option><option>Hard</option>
            </select>
          </div>
          <div>
            <label for="reception-rounds">Number of questions</label>
            <select name="rounds" id="reception-rounds"><option>1</option><option>3</option><option>5</option></select>
          </div>
        </div>
        <label for="reception-focus">Topic to prioritize (optional)</label>
        <input name="focus" id="reception-focus" maxlength="100" placeholder="Graphs, caching, or model serving">
      </fieldset>

      <fieldset data-step aria-labelledby="reception-question" hidden>
        <label for="reception-feedback">Feedback timing</label>
        <select name="feedback" id="reception-feedback">
          <option value="immediate">Practice · feedback after each answer</option>
          <option value="debrief">Mock interview · feedback at the end</option>
        </select>
        <label class="reception-check"><input type="checkbox" name="autoSpeak"> Read panel questions aloud automatically</label>
      </fieldset>

      <fieldset data-step aria-labelledby="reception-question" hidden>
        <dl class="reception-summary"></dl>
      </fieldset>

      <div class="reception-actions">
        <button type="button" data-back class="secondary" hidden>Back</button>
        <button type="button" data-training class="secondary">Training activities</button>
        <button type="submit" data-continue>Continue</button>
      </div>
    </form>`;

  const form = dialog.querySelector("form");
  const fields = form.elements;
  for (const [value, label] of tracks) fields.track.add(new Option(label, value));
  const defaults = defaultInterviewProfile(zone);
  fields.role.value = defaults.role;
  fields.track.value = defaults.track;
  fields.rounds.value = String(defaults.rounds);
  fields.feedback.value = defaults.feedback;
  fields.autoSpeak.checked = defaults.autoSpeak;

  if (previous?.zone === zone) {
    for (const name of ["track", "difficulty", "rounds", "feedback"]) {
      const value = String(previous[name] ?? "");
      if ([...fields[name].options].some((option) => option.value === value)) fields[name].value = value;
    }
    fields.role.value = previous.role || defaults.role;
    fields.company.value = previous.company ?? "";
    fields.focus.value = previous.focus ?? "";
    fields.autoSpeak.checked = previous.autoSpeak !== false;
  }

  const prompts = [
    "Welcome. Which role are you preparing for?",
    "What would you like the panel to ask you about?",
    "How would you like the interview to run?",
    "Is this the interview you had in mind?",
  ];
  const steps = form.querySelectorAll("[data-step]");
  const question = form.querySelector("#reception-question");
  const summary = form.querySelector(".reception-summary");
  const back = form.querySelector("[data-back]");
  const training = form.querySelector("[data-training]");
  const next = form.querySelector("[data-continue]");
  let step = 0;
  let readAloud = false;

  const settings = () => ({
    zone,
    role: fields.role.value.trim() || defaults.role,
    company: fields.company.value.trim(),
    track: fields.track.value,
    difficulty: fields.difficulty.value,
    rounds: Number(fields.rounds.value),
    focus: fields.focus.value.trim(),
    feedback: fields.feedback.value,
    autoSpeak: fields.autoSpeak.checked,
  });

  function showStep() {
    const last = step === steps.length - 1;
    steps.forEach((section, index) => { section.hidden = index !== step; });
    dialog.querySelector(".reception-progress").textContent = `Step ${step + 1} of ${steps.length}`;
    question.textContent = prompts[step];
    back.hidden = step === 0;
    training.hidden = step !== 0;
    next.textContent = last ? "Enter interview room" : "Continue";
    if (last) {
      const profile = settings();
      summary.replaceChildren();
      for (const [name, value] of [
        ["Role", profile.role],
        ["Company", profile.company || "General practice"],
        ["Track", fields.track.selectedOptions[0].textContent],
        ["Difficulty", profile.difficulty || "Any difficulty"],
        ["Questions", profile.rounds],
        ["Topic priority", profile.focus || "Any topic"],
        ["Feedback", profile.feedback === "debrief" ? "At the end" : "After each answer"],
        ["Read aloud", profile.autoSpeak ? "On" : "Off"],
      ]) {
        const label = document.createElement("dt");
        const text = document.createElement("dd");
        label.textContent = name;
        text.textContent = value;
        summary.append(label, text);
      }
    }
    question.focus({ preventScroll: true });
    if (readAloud) speakInterviewText(prompts[step]);
  }

  function close(restoreFocus = true) {
    window.speechSynthesis?.cancel();
    dialog.close();
    dialog.remove();
    if (restoreFocus && trigger?.isConnected) trigger.focus();
  }

  dialog.querySelector("[data-listen]").hidden = !("speechSynthesis" in window);
  dialog.querySelector("[data-listen]").onclick = () => {
    readAloud = true;
    speakInterviewText(prompts[step]);
  };
  dialog.querySelector("[data-cancel]").onclick = () => close();
  dialog.addEventListener("cancel", (event) => { event.preventDefault(); close(); });
  back.onclick = () => { step--; showStep(); };
  training.onclick = () => { close(false); onTraining(); };
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (step < steps.length - 1) {
      step++;
      showStep();
      return;
    }
    const profile = settings();
    close(false);
    onStart(profile);
  });

  document.body.append(dialog);
  dialog.showModal();
  showStep();
}
