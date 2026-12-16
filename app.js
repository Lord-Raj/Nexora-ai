const $ = (selector) => document.querySelector(selector);
const messages = $("#messages");
const promptBox = $("#prompt");
const sendBtn = $("#sendBtn");
const welcome = $("#welcome");
const modeLabel = $("#modeLabel");
const toast = $("#toast");

let mode = "chat";
let history = [];

const modeNames = {
  chat: "AI Chat",
  writer: "AI Writer",
  summarizer: "Summarizer",
  study: "Study Assistant",
  coding: "Coding Helper"
};

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2600);
}

function setMode(nextMode) {
  mode = modeNames[nextMode] ? nextMode : "chat";
  modeLabel.textContent = modeNames[mode];
  document.querySelectorAll(".tool-link").forEach(button => {
    button.classList.toggle("active", button.dataset.mode === mode);
  });
  const placeholders = {
    chat: "Message NEXORA...",
    writer: "What would you like me to write?",
    summarizer: "Paste the text you want summarized...",
    study: "What subject or topic are you studying?",
    coding: "Describe your coding question..."
  };
  promptBox.placeholder = placeholders[mode];
  $("#sidebar").classList.remove("open");
  promptBox.focus();
}

function addMessage(role, text, isError = false) {
  const row = document.createElement("div");
  row.className = `message ${role}`;
  const avatar = document.createElement("div");
  avatar.className = "avatar";
  avatar.textContent = role === "user" ? "You" : "✦";
  const bubble = document.createElement("div");
  bubble.className = "bubble" + (isError ? " error" : "");
  bubble.textContent = text;
  row.append(avatar, bubble);
  messages.appendChild(row);
  row.scrollIntoView({ behavior: "smooth", block: "nearest" });
  return bubble;
}

function modeInstruction(selectedMode) {
  const instructions = {
    chat: "Answer helpfully, accurately and clearly.",
    writer: "Act as a skilled writing assistant. Produce polished writing and follow the user's requested tone and format.",
    summarizer: "Summarize the text the user provides. Preserve the key points and do not invent details. If no text is provided, ask them to paste it.",
    study: "Act as a friendly study tutor. Explain concepts simply, use examples, and encourage learning rather than simply doing all the work.",
    coding: "Act as a patient programming tutor. Explain code clearly, point out assumptions, and provide safe, beginner-friendly examples."
  };
  return instructions[selectedMode] || instructions.chat;
}

async function sendMessage(prefill) {
  const message = (typeof prefill === "string" ? prefill : promptBox.value).trim();
  if (!message || sendBtn.disabled) return;

  welcome.hidden = true;
  addMessage("user", message);
  promptBox.value = "";
  promptBox.style.height = "auto";
  const waiting = addMessage("assistant", "NEXORA is thinking…");
  sendBtn.disabled = true;

  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message, mode, instruction: modeInstruction(mode) })
    });

    const raw = await response.text();
    let data;
    try { data = raw ? JSON.parse(raw) : {}; }
    catch { throw new Error(`Server returned an invalid response (HTTP ${response.status}).`); }

    if (!response.ok) throw new Error(data.error || `Request failed (HTTP ${response.status}).`);
    if (!data.reply) throw new Error(data.error || "The AI did not return a reply.");
    waiting.textContent = data.reply;
    history.push({ role: "user", content: message }, { role: "assistant", content: data.reply });
  } catch (error) {
    waiting.textContent = `Sorry, I couldn't get a response. ${error.message} Check that the AI service is enabled in your hosting settings.`;
    waiting.classList.add("error");
  } finally {
    sendBtn.disabled = false;
    promptBox.focus();
  }
}

sendBtn.addEventListener("click", () => sendMessage());
promptBox.addEventListener("keydown", event => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    sendMessage();
  }
});
promptBox.addEventListener("input", () => {
  promptBox.style.height = "auto";
  promptBox.style.height = Math.min(promptBox.scrollHeight, 150) + "px";
});

document.querySelectorAll(".tool-link").forEach(button => {
  button.addEventListener("click", () => setMode(button.dataset.mode));
});
document.querySelectorAll(".suggestion").forEach(button => {
  button.addEventListener("click", () => {
    if (button.dataset.mode) setMode(button.dataset.mode);
    sendMessage(button.dataset.prompt);
  });
});
$("#newChatBtn").addEventListener("click", () => {
  messages.replaceChildren();
  welcome.hidden = false;
  history = [];
  setMode("chat");
});
$("#menuBtn").addEventListener("click", () => $("#sidebar").classList.toggle("open"));
