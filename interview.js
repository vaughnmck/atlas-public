"use strict";

const frame = document.getElementById("atlas-map");
const loading = document.getElementById("loading");
const sourceDialog = document.getElementById("sources");
const boards = { 10: "Projection", 12: "Engines" };
let boardData;
let selectedBoard = location.hash === "#engines" ? 12 : 10;
let selectedScale = "log";
let ready = false;

function showError(message) {
  loading.hidden = true;
  document.getElementById("error-message").textContent = message;
  document.getElementById("error").hidden = false;
}

function send(action, extra = {}) {
  if (ready) frame.contentWindow.postMessage({ type: "atlas-interview", action, ...extra }, location.origin);
}

function showBoard(preset) {
  selectedBoard = preset;
  document.querySelectorAll("[data-board]").forEach(button => {
    button.setAttribute("aria-pressed", String(Number(button.dataset.board) === preset));
  });
  history.replaceState(null, "", preset === 12 ? "#engines" : location.pathname);
  if (boardData) {
    const name = boards[preset];
    const board = boardData.continents[name];
    document.getElementById("board-basis").textContent = board.unitShort.toLowerCase() + " · " + board.per;
    document.getElementById("source-board").textContent = name;
    document.getElementById("source-unit").textContent = board.unit;
    document.getElementById("source-claim").textContent = board.claim;
  }
}

document.querySelectorAll("[data-board]").forEach(button => {
  button.addEventListener("click", () => {
    showBoard(Number(button.dataset.board));
    send("board", { preset: selectedBoard });
  });
});
document.querySelectorAll("[data-action]").forEach(button => {
  button.addEventListener("click", () => send(button.dataset.action));
});
document.querySelectorAll("[data-scale]").forEach(button => {
  button.addEventListener("click", () => {
    selectedScale = button.dataset.scale;
    document.querySelectorAll("[data-scale]").forEach(option => {
      option.setAttribute("aria-pressed", String(option.dataset.scale === selectedScale));
    });
    send("scale", { scale: selectedScale });
  });
});
document.getElementById("open-sources").addEventListener("click", () => sourceDialog.showModal());
document.getElementById("close-sources").addEventListener("click", () => sourceDialog.close());
document.getElementById("reload").addEventListener("click", () => location.reload());

window.addEventListener("message", event => {
  if (event.source !== frame.contentWindow || event.origin !== location.origin) return;
  const message = event.data;
  if (message?.type === "atlas-interview-ready") {
    ready = true;
    loading.hidden = true;
    send("board", { preset: selectedBoard });
    send("scale", { scale: selectedScale });
  }
  if (message?.type === "atlas-interview-board" && boards[message.preset]) showBoard(message.preset);
  if (message?.type === "atlas-interview-error") showError(message.message);
  if (message?.type === "atlas-interview-reference") {
    const note = document.getElementById("source-reference");
    note.textContent = "This edition contains Projection and Engines. Referenced source board: " + message.board + ".";
    note.hidden = false;
    sourceDialog.showModal();
  }
});

window.addEventListener("keydown", event => {
  if (sourceDialog.open || event.metaKey || event.ctrlKey || event.altKey) return;
  if (event.key === "1" || event.key === "2") {
    showBoard(event.key === "1" ? 10 : 12);
    send("board", { preset: selectedBoard });
  }
  if (event.key.toLowerCase() === "r") send("reset");
});

async function start() {
  try {
    const response = await fetch('data/atlas.json');
    if (!response.ok) throw new Error('The saved Atlas snapshot could not be loaded.');
    boardData = await response.json();
    document.getElementById('source-date').textContent = boardData.asOfBasis;
    showBoard(selectedBoard);
    frame.src = 'map.html?v=9c79ccd9104d';
  } catch (error) { showError(error.message); }
}
start();
