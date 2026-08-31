const state = {
  cards: [],
  index: 0,
  known: new Set(),
  mode: "cards",
  choiceCard: null,
  typingCard: null,
  choiceAnswered: false,
  typingAnswered: false
};

const $ = id => document.getElementById(id);

function normalize(s) {
  return s.toLowerCase().trim()
    .replace(/[.,!?;:()[\]{}"']/g, "")
    .replace(/\s+/g, " ");
}

function parseVocab(text) {
  const lines = text
    .split(/\r?\n/)
    .map(x => x.trim())
    .filter(Boolean);

  const cards = [];

  for (let i = 0; i + 1 < lines.length; i += 2) {
    cards.push({
      german: lines[i],
      english: lines[i + 1]
    });
  }

  return cards;
}

function loadCards(cards, source = "Vocabulary loaded") {
  if (!cards.length) {
    alert(
      "I couldn't find any vocabulary pairs. " +
      "Make sure German and English alternate on separate lines."
    );
    return;
  }

  state.cards = cards;
  state.index = 0;
  state.known = new Set();

  $("studySection").classList.remove("hidden");
  $("emptyState").classList.add("hidden");

  $("fileStatus").textContent =
    `${source}: ${cards.length} word pair${cards.length === 1 ? "" : "s"}.`;

  render();
}

$("fileInput").addEventListener("change", async event => {
  const file = event.target.files[0];

  if (!file) return;

  const text = await file.text();

  loadCards(
    parseVocab(text),
    `Loaded ${file.name}`
  );
});

$("loadSampleBtn").addEventListener("click", () => {
  loadCards([
    { german: "der Apfel", english: "the apple" },
    { german: "das Haus", english: "the house" },
    { german: "die Schule", english: "the school" },
    { german: "das Buch", english: "the book" },
    { german: "der Freund", english: "the friend" },
    { german: "die Familie", english: "the family" },
    { german: "essen", english: "to eat" },
    { german: "trinken", english: "to drink" }
  ], "Sample deck loaded");
});

function render() {
  if (!state.cards.length) return;

  const card = state.cards[state.index];

  $("frontWord").textContent = card.german;
  $("backWord").textContent = card.english;

  $("flashcard").classList.remove("flipped");

  $("deckInfo").textContent =
    `${state.cards.length} vocabulary pairs`;

  $("progressText").textContent =
    `Card ${state.index + 1} of ${state.cards.length}`;

  $("scoreText").textContent =
    `Known: ${state.known.size}`;

  $("progressBar").style.width =
    `${((state.index + 1) / state.cards.length) * 100}%`;

  $("prevBtn").disabled = state.index === 0;
  $("nextBtn").disabled =
    state.index === state.cards.length - 1;

  if (state.mode === "choice") {
    renderChoice();
  }

  if (state.mode === "typing") {
    renderTyping();
  }
}

$("flashcard").addEventListener("click", () => {
  $("flashcard").classList.toggle("flipped");
});

$("prevBtn").addEventListener("click", () => {
  if (state.index > 0) {
    state.index--;
    render();
  }
});

$("nextBtn").addEventListener("click", () => {
  if (state.index < state.cards.length - 1) {
    state.index++;
    render();
  }
});

$("knownBtn").addEventListener("click", () => {
  state.known.add(state.index);

  if (state.index < state.cards.length - 1) {
    state.index++;
  }

  render();
});

$("practiceBtn").addEventListener("click", () => {
  state.known.delete(state.index);

  if (state.index < state.cards.length - 1) {
    state.index++;
  }

  render();
});

$("shuffleBtn").addEventListener("click", () => {
  for (let i = state.cards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));

    [state.cards[i], state.cards[j]] =
      [state.cards[j], state.cards[i]];
  }

  state.index = 0;
  state.known.clear();

  render();
});

document.querySelectorAll(".tab").forEach(tab => {
  tab.addEventListener("click", () => {

    document
      .querySelectorAll(".tab")
      .forEach(x => x.classList.remove("active"));

    tab.classList.add("active");

    state.mode = tab.dataset.mode;

    $("cardsMode").classList.toggle(
      "hidden",
      state.mode !== "cards"
    );

    $("choiceMode").classList.toggle(
      "hidden",
      state.mode !== "choice"
    );

    $("typingMode").classList.toggle(
      "hidden",
      state.mode !== "typing"
    );

    render();
  });
});

function renderChoice() {
  const card =
    state.cards[
      Math.floor(Math.random() * state.cards.length)
    ];

  state.choiceCard = card;
  state.choiceAnswered = false;

  $("choiceQuestion").textContent = card.german;
  $("choiceFeedback").textContent = "";
  $("choiceNext").style.display = "none";

  const others = state.cards
    .filter(x => x !== card)
    .sort(() => Math.random() - 0.5)
    .slice(0, 3);

  const answers =
    [card, ...others]
      .sort(() => Math.random() - 0.5);

  $("choiceOptions").innerHTML = "";

  answers.forEach(answer => {
    const button = document.createElement("button");

    button.textContent = answer.english;

    button.addEventListener("click", () => {
      answerChoice(button, answer);
    });

    $("choiceOptions").appendChild(button);
  });
}

function answerChoice(button, answer) {
  if (state.choiceAnswered) return;

  state.choiceAnswered = true;

  const buttons =
    [...$("choiceOptions").children];

  buttons.forEach(button => {
    button.disabled = true;
  });

  if (answer === state.choiceCard) {

    button.classList.add("correct");

    $("choiceFeedback").textContent =
      "✓ Correct!";

    $("choiceFeedback").style.color =
      "var(--success)";

  } else {

    button.classList.add("wrong");

    $("choiceFeedback").textContent =
      `✗ Correct answer: ${state.choiceCard.english}`;

    $("choiceFeedback").style.color =
      "var(--danger)";

    const correct =
      buttons.find(
        button =>
          button.textContent ===
          state.choiceCard.english
      );

    if (correct) {
      correct.classList.add("correct");
    }
  }

  $("choiceNext").style.display =
    "inline-block";
}

$("choiceNext").addEventListener(
  "click",
  renderChoice
);

function renderTyping() {
  state.typingCard =
    state.cards[
      Math.floor(Math.random() * state.cards.length)
    ];

  state.typingAnswered = false;

  $("typingQuestion").textContent =
    state.typingCard.german;

  $("typingInput").value = "";

  $("typingFeedback").textContent = "";

  $("typingInput").focus();
}

function checkTyping() {
  if (state.typingAnswered) return;

  const answer =
    normalize($("typingInput").value);

  if (!answer) return;

  state.typingAnswered = true;

  const correct =
    normalize(state.typingCard.english);

  if (answer === correct) {

    $("typingFeedback").textContent =
      "✓ Correct!";

    $("typingFeedback").style.color =
      "var(--success)";

  } else {

    $("typingFeedback").textContent =
      `✗ Answer: ${state.typingCard.english}`;

    $("typingFeedback").style.color =
      "var(--danger)";
  }
}

$("checkTyping").addEventListener(
  "click",
  checkTyping
);

$("typingInput").addEventListener(
  "keydown",
  event => {
    if (event.key === "Enter") {
      checkTyping();
    }
  }
);

$("typingNext").addEventListener(
  "click",
  renderTyping
);

$("resetBtn").addEventListener("click", () => {
  state.known.clear();
  state.index = 0;
  render();
});

$("clearBtn").addEventListener("click", () => {
  state.cards = [];
  state.known.clear();

  $("studySection").classList.add("hidden");
  $("emptyState").classList.remove("hidden");

  $("fileStatus").textContent =
    "No vocabulary loaded.";

  $("fileInput").value = "";
});

$("themeBtn").addEventListener("click", () => {
  document.body.classList.toggle("dark");

  $("themeBtn").textContent =
    document.body.classList.contains("dark")
      ? "☀"
      : "☾";

  localStorage.setItem(
    "germanTheme",
    document.body.classList.contains("dark")
      ? "dark"
      : "light"
  );
});

if (localStorage.getItem("germanTheme") === "dark") {
  document.body.classList.add("dark");
  $("themeBtn").textContent = "☀";
}