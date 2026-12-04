const careerVerseTracks = ["dsa", "design", "ai", "interview"];

async function loadSharedQuestions(track, signal) {
  const response = await fetch("api/question-bank/" + track, { signal });
  if (!response.ok) throw new Error("The shared question bank is unavailable.");
  return response.json();
}

function addQuestionLibrary(room, zone) {
  const track = careerVerseTracks[zone];
  if (!track) return;

  const library = document.createElement("details");
  library.className = "panel shared-library";
  library.innerHTML = '<summary>NextLevel question bank</summary><p role="status"></p><ul></ul>';
  const status = library.querySelector("p");
  const list = library.querySelector("ul");
  library.addEventListener("toggle", async () => {
    if (!library.open || library.dataset.loaded) return;
    library.dataset.loaded = "true";
    status.textContent = "Loading questions…";
    try {
      const questions = await loadSharedQuestions(track, AbortSignal.timeout(5000));
      questions.sort((a, b) => a.topic.localeCompare(b.topic) || a.id - b.id);
      status.textContent = questions.length
        ? "Open a question in the NextLevel practice workspace."
        : "No shared questions in this track yet.";
      for (const question of questions) {
        const row = document.createElement("li");
        const link = document.createElement("a");
        link.href = "/practice/" + question.id;
        link.textContent = question.question;
        const metadata = document.createElement("small");
        metadata.textContent = [question.topic, question.difficulty].filter(Boolean).join(" · ");
        row.append(link, metadata);
        list.append(row);
      }
    } catch {
      delete library.dataset.loaded;
      status.textContent = "The question bank is unavailable. Reopen this section to retry.";
    }
  });
  room.append(library);
}
