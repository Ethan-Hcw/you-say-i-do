"use strict";

const categories = window.GAME_CATEGORIES;
const questions = categories.flatMap(category => category.questions.map((text, index) => ({
  id: category.id + "-" + (index + 1),
  category: category.id,
  text
})));
const questionsById = new Map(questions.map(question => [question.id, question]));
const categoryNames = new Map(categories.map(category => [category.id, category.name]));
const storageKey = "you-say-i-do.game.v1";
const durations = [30, 45, 60];
const defaultDuration = 45;

const categoryContainer = document.getElementById("categories");
const remainingCount = document.getElementById("remaining-count");
const usedCount = document.getElementById("used-count");
const totalCount = document.getElementById("total-count");
const overallProgress = document.getElementById("overall-progress");
const questionText = document.getElementById("question-text");
const prompt = document.querySelector(".prompt");
const promptTag = document.getElementById("prompt-tag");
const promptHint = document.getElementById("prompt-hint");
const drawButton = document.getElementById("draw-button");
const drawLabel = document.getElementById("draw-label");
const revealButton = document.getElementById("reveal-button");
const timerPanel = document.getElementById("timer");
const timerStatus = document.getElementById("timer-status");
const timerDisplay = document.getElementById("timer-display");
const durationButtons = Array.from(document.querySelectorAll("[data-duration]"));
const timerButton = document.getElementById("timer-button");
const timerReset = document.getElementById("timer-reset");
const gameReset = document.getElementById("game-reset");
const resetDialog = document.getElementById("reset-dialog");
const gameStatus = document.getElementById("game-status");
const hostRules = document.getElementById("host-rules");

function newGame() {
  return {
    category: "all",
    usedIds: new Set(),
    currentId: null,
    revealed: false,
    duration: defaultDuration,
    remainingMs: defaultDuration * 1000,
    deadline: null
  };
}

function loadGame() {
  const fresh = newGame();
  try {
    const saved = JSON.parse(sessionStorage.getItem(storageKey));
    if (!saved || !Array.isArray(saved.usedIds)) return fresh;

    fresh.usedIds = new Set(saved.usedIds.filter(id => questionsById.has(id)));
    fresh.category = categoryNames.has(saved.category) ? saved.category : "all";
    fresh.duration = durations.includes(saved.duration) ? saved.duration : defaultDuration;
    fresh.remainingMs = fresh.duration * 1000;
    if (!fresh.usedIds.has(saved.currentId)) return fresh;

    fresh.currentId = saved.currentId;
    if (Number.isFinite(saved.remainingMs)) {
      fresh.remainingMs = Math.max(0, Math.min(fresh.remainingMs, saved.remainingMs));
    }
    if (Number.isFinite(saved.deadline)) {
      fresh.deadline = Math.min(saved.deadline, Date.now() + fresh.duration * 1000);
    }
  } catch {
    // The game also works when session storage is unavailable.
  }
  return fresh;
}

let game = loadGame();
let timerInterval = null;

function saveGame() {
  try {
    sessionStorage.setItem(storageKey, JSON.stringify({
      category: game.category,
      usedIds: Array.from(game.usedIds),
      currentId: game.currentId,
      duration: game.duration,
      remainingMs: game.remainingMs,
      deadline: game.deadline
    }));
  } catch {
    // Keep playing in memory when session storage is unavailable.
  }
}

function availableQuestions() {
  return questions.filter(question =>
    !game.usedIds.has(question.id) &&
    (game.category === "all" || question.category === game.category)
  );
}

function announce(message) {
  gameStatus.textContent = message;
}

function renderGame() {
  const current = questionsById.get(game.currentId);
  const remaining = availableQuestions().length;
  const used = game.usedIds.size;

  for (const button of categoryContainer.children) {
    button.setAttribute("aria-pressed", String(button.dataset.category === game.category));
  }
  remainingCount.textContent = remaining;
  usedCount.textContent = used;
  overallProgress.value = used;
  gameReset.disabled = used === 0;
  drawButton.disabled = remaining === 0;
  drawLabel.textContent = remaining === 0 ? "本類已抽完" : current ? "抽下一題" : "隨機抽題";
  if (used === questions.length) drawLabel.textContent = "全部已抽完";

  revealButton.disabled = !current;
  revealButton.textContent = game.revealed ? "隱藏題目" : "顯示題目";
  prompt.dataset.revealed = String(game.revealed);
  if (!current) {
    promptTag.textContent = "待抽題";
    questionText.textContent = "準備好了嗎？";
    promptHint.textContent = "先抽一題，再把手機交給 A。";
  } else {
    promptTag.textContent = categoryNames.get(current.category);
    questionText.textContent = game.revealed ? current.text : "題目已隱藏";
    promptHint.textContent = game.revealed
      ? "只給 A 看，看完請把題目藏起來。"
      : "請 A 拿好手機，再按「顯示題目」。";
  }
  renderTimer();
}

function renderTimer() {
  const seconds = Math.ceil(game.remainingMs / 1000);
  const formatted = "00:" + String(seconds).padStart(2, "0");
  const display = seconds === 60 ? "01:00" : formatted;
  if (timerDisplay.textContent !== display) timerDisplay.textContent = display;

  let state = "ready";
  let status = "準備中";
  let buttonLabel = "開始計時";
  if (game.deadline !== null) {
    state = "running";
    status = "倒數中";
    buttonLabel = "暫停";
  } else if (seconds === 0) {
    state = "finished";
    status = "時間到！";
    buttonLabel = "重新計時";
  } else if (game.remainingMs < game.duration * 1000) {
    state = "paused";
    status = "已暫停";
    buttonLabel = "繼續計時";
  }

  timerPanel.dataset.state = state;
  if (timerStatus.textContent !== status) timerStatus.textContent = status;
  if (timerButton.textContent !== buttonLabel) timerButton.textContent = buttonLabel;
  timerButton.disabled = game.currentId === null;
  timerReset.disabled = state === "ready";
  for (const button of durationButtons) {
    button.setAttribute("aria-pressed", String(Number(button.dataset.duration) === game.duration));
    button.disabled = state === "running";
  }
}

function stopTimerInterval() {
  if (timerInterval === null) return;
  window.clearInterval(timerInterval);
  timerInterval = null;
}

function updateCountdown() {
  if (game.deadline === null) return;

  game.remainingMs = Math.max(0, game.deadline - Date.now());
  if (game.remainingMs === 0) {
    game.deadline = null;
    stopTimerInterval();
    saveGame();
  }
  renderTimer();
}

function resetCountdown() {
  stopTimerInterval();
  game.deadline = null;
  game.remainingMs = game.duration * 1000;
}

function resumeCountdown() {
  updateCountdown();
  if (game.deadline !== null) timerInterval = window.setInterval(updateCountdown, 125);
}

function createCategoryButton(category) {
  const button = document.createElement("button");
  button.type = "button";
  button.dataset.category = category.id;
  button.textContent = category.name;
  if (category.difficulty > 0) {
    const stars = document.createElement("small");
    stars.setAttribute("aria-hidden", "true");
    stars.textContent = "★".repeat(category.difficulty);
    button.setAttribute("aria-label", category.name + "，難度 " + category.difficulty + " 星");
    button.append(stars);
  }
  button.addEventListener("click", () => {
    if (game.category === category.id) return;
    game.category = category.id;
    renderGame();
    saveGame();

    const remaining = availableQuestions().length;
    announce(remaining > 0
      ? category.name + "剩餘 " + remaining + " 題。"
      : category.name + "已抽完，請選其他分類或重置遊戲。");
  });
  return button;
}

drawButton.addEventListener("click", () => {
  const available = availableQuestions();
  if (available.length === 0) return;

  const question = available[Math.floor(Math.random() * available.length)];
  game.usedIds.add(question.id);
  game.currentId = question.id;
  game.revealed = false;
  resetCountdown();
  renderGame();
  saveGame();
  announce("已抽出一題。題目已隱藏。");
});

revealButton.addEventListener("click", () => {
  if (game.currentId === null) return;
  game.revealed = !game.revealed;
  renderGame();
});

for (const button of durationButtons) {
  button.addEventListener("click", () => {
    const duration = Number(button.dataset.duration);
    if (game.deadline !== null || game.duration === duration) return;
    game.duration = duration;
    resetCountdown();
    renderTimer();
    saveGame();
  });
}

timerButton.addEventListener("click", () => {
  if (game.currentId === null) return;

  if (game.deadline !== null) {
    updateCountdown();
    if (game.deadline !== null) {
      game.deadline = null;
      stopTimerInterval();
    }
  } else {
    if (game.remainingMs === 0) resetCountdown();
    game.revealed = false;
    game.deadline = Date.now() + game.remainingMs;
    resumeCountdown();
  }
  renderGame();
  saveGame();
});

timerReset.addEventListener("click", () => {
  resetCountdown();
  renderTimer();
  saveGame();
});

function resetGame() {
  stopTimerInterval();
  game = newGame();
  renderGame();
  saveGame();
  drawButton.focus();
  announce("已重置遊戲，可以重新抽題。");
}

gameReset.addEventListener("click", () => {
  if (typeof resetDialog.showModal === "function") {
    resetDialog.returnValue = "cancel";
    resetDialog.showModal();
  } else if (window.confirm("重置遊戲並清除抽題進度？")) {
    resetGame();
  }
});

resetDialog.addEventListener("close", () => {
  if (resetDialog.returnValue === "reset") resetGame();
});

document.getElementById("rules-link").addEventListener("click", () => {
  hostRules.open = true;
});
document.addEventListener("visibilitychange", updateCountdown);
window.addEventListener("pageshow", updateCountdown);

categoryContainer.append(createCategoryButton({ id: "all", name: "全部題目", difficulty: 0 }));
categoryContainer.append(...categories.map(createCategoryButton));
overallProgress.max = questions.length;
totalCount.textContent = " / " + questions.length + " 題";
resumeCountdown();
renderGame();
