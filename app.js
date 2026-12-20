
/* ==========================================
   NEXORA AI — MAIN APPLICATION
   PART 1 OF 3
   ========================================== */

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => document.querySelectorAll(selector);

// Main elements
const messages = $("#messages");
const promptBox = $("#prompt");
const sendBtn = $("#sendBtn");
const welcome = $("#welcome");
const modeLabel = $("#modeLabel");
const toast = $("#toast");

const chatSection = $("#chatSection");
const productSection = $("#productSection");
const profileSection = $("#profileSection");

const productHeading = $("#productHeading");
const productDescription = $("#productDescription");
const productWorkspace = $("#productWorkspace");

// Profile elements
const profileModal = $("#profileModal");
const usernameInput = $("#usernameInput");
const bioInput = $("#bioInput");

// App state
let mode = "chat";
let history = [];
let activeProduct = null;
let toastTimeout = null;

// Product information
const products = {
  edunova: {
    name: "EduNova",
    description: "Your personal AI-powered learning workspace.",
    icon: "📚"
  },
  clipforge: {
    name: "ClipForge",
    description: "Turn creative ideas into video content.",
    icon: "🎬"
  },
  moneymap: {
    name: "MoneyMap",
    description: "Organise your money and understand your spending.",
    icon: "💰"
  },
  portify: {
    name: "Portify",
    description: "Build and showcase your personal portfolio.",
    icon: "🌐"
  },
  designdeck: {
    name: "DesignDeck",
    description: "Your creative space for design ideas.",
    icon: "🎨"
  },
  taskflow: {
    name: "TaskFlow",
    description: "Plan your day and manage your tasks.",
    icon: "⚡"
  },
  gamesphere: {
    name: "GameSphere",
    description: "Explore your gaming world.",
    icon: "🎮"
  },
  pixelmarket: {
    name: "PixelMarket",
    description: "Explore digital products and resources.",
    icon: "🛍️"
  }
};

const modeNames = {
  chat: "AI Chat",
  writer: "AI Writer",
  summarizer: "Summarizer",
  study: "Study Assistant",
  coding: "Coding Assistant"
};

// ==========================================
// STORAGE HELPERS
// ==========================================

function readStore(key, fallback = []) {
  try {
    const value = localStorage.getItem("nexora_" + key);
    return value ? JSON.parse(value) : fallback;
  } catch (error) {
    console.error("Storage read error:", error);
    return fallback;
  }
}

function saveStore(key, value) {
  try {
    localStorage.setItem("nexora_" + key, JSON.stringify(value));
    return true;
  } catch (error) {
    console.error("Storage save error:", error);
    showToast("Could not save data on this device.");
    return false;
  }
}

// ==========================================
// GENERAL HELPERS
// ==========================================

function showToast(message) {
  if (!toast) return;

  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    toast.classList.remove("show");
  }, 2500);
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => {
    const replacements = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    };

    return replacements[character];
  });
}

function closeSidebar() {
  const sidebar = $("#sidebar");
  const overlay = $("#sidebarOverlay");
  const menuBtn = $("#menuBtn");

  sidebar?.classList.remove("open");

  if (overlay) {
    overlay.hidden = true;
    overlay.classList.remove("show");
  }

  menuBtn?.setAttribute("aria-expanded", "false");
}

function clearActiveNavigation() {
  $$(".tool-link, .nav-link, [data-mode], [data-product]").forEach((item) => {
    item.classList.remove("active");
  });
}

function showSection(section) {
  [chatSection, productSection, profileSection].forEach((item) => {
    if (item) item.hidden = true;
  });

  if (section) section.hidden = false;
}

// ==========================================
// NAVIGATION
// ==========================================

function setMode(newMode) {
  mode = newMode;
  activeProduct = null;

  closeSidebar();
  clearActiveNavigation();

  showSection(chatSection);

  if (modeLabel) {
    modeLabel.textContent = modeNames[newMode] || "AI Chat";
  }

  const activeButton = document.querySelector(
    `[data-mode="${newMode}"]`
  );

  activeButton?.classList.add("active");

  if (promptBox) {
    promptBox.placeholder = "Ask NEXORA anything...";
  }
}

// ==========================================
// CHAT UI
// ==========================================

function addMessage(role, content) {
  if (!messages) return;

  if (welcome) welcome.hidden = true;

  const message = document.createElement("div");
  message.className = `message ${role}-message`;

  const label = role === "user" ? "You" : "NEXORA";

  message.innerHTML = `
    <div class="message-label">${label}</div>
    <div class="message-content">${escapeHTML(content)}</div>
  `;

  messages.appendChild(message);
  messages.scrollTop = messages.scrollHeight;
}

function modeInstruction() {
  const instructions = {
    chat: "Answer clearly and helpfully.",
    writer: "Help write, rewrite and improve text.",
    summarizer: "Summarise the supplied information clearly.",
    study: "Explain concepts in a student-friendly way.",
    coding: "Help with programming and explain code."
  };

  return instructions[mode] || instructions.chat;
}

// ==========================================
// AI CONNECTION
// Uses the existing /api/chat backend.
// Do not change the backend for this section.
// ==========================================

async function askAI(userMessage) {
  const response = await fetch("/api/chat", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      message: userMessage,
      history: history,
      mode: mode,
      instruction: modeInstruction()
    })
  });

  if (!response.ok) {
    throw new Error("AI request failed. Please try again.");
  }

  const data = await response.json();

  const answer =
    data.reply ||
    data.response ||
    data.message ||
    data.result;

  if (!answer) {
    throw new Error("The AI returned an empty response.");
  }

  return answer;
}

async function sendMessage() {
  if (!promptBox || !sendBtn) return;

  const userMessage = promptBox.value.trim();

  if (!userMessage) return;

  addMessage("user", userMessage);

  history.push({
    role: "user",
    content: userMessage
  });

  promptBox.value = "";
  sendBtn.disabled = true;

  const oldButtonText = sendBtn.textContent;
  sendBtn.textContent = "Thinking...";

  try {
    const answer = await askAI(userMessage);

    addMessage("assistant", answer);

    history.push({
      role: "assistant",
      content: answer
    });

    if (history.length > 20) {
      history = history.slice(-20);
    }
  } catch (error) {
    console.error(error);
    addMessage(
      "assistant",
      "I couldn't connect to the AI right now. Please try again."
    );
  } finally {
    sendBtn.disabled = false;
    sendBtn.textContent = oldButtonText || "Send";
    promptBox.focus();
  }
}

// ==========================================
// SHARED PRODUCT UI HELPERS
// ==========================================

function productDashboard(title, description, content) {
  return `
    <div class="product-dashboard">

      <div class="product-welcome">
        <div>
          <h2>${escapeHTML(title)}</h2>
          <p>${escapeHTML(description)}</p>
        </div>
      </div>

      ${content}

    </div>
  `;
}

function productPanel(title, description, content) {
  return `
    <div class="product-panel">
      <h3>${escapeHTML(title)}</h3>
      <p>${escapeHTML(description)}</p>
      ${content}
    </div>
  `;
}

function productButton(text, action = "") {
  return `
    <button
      class="product-action"
      type="button"
      ${action ? `data-action="${escapeHTML(action)}"` : ""}
    >
      ${escapeHTML(text)}
    </button>
  `;
}

function productInput(label, name, placeholder = "") {
  return `
    <label class="product-field">
      <span>${escapeHTML(label)}</span>
      <input
        name="${escapeHTML(name)}"
        placeholder="${escapeHTML(placeholder)}"
        required
      >
    </label>
  `;
}

function productTextarea(label, name, placeholder = "") {
  return `
    <label class="product-field">
      <span>${escapeHTML(label)}</span>
      <textarea
        name="${escapeHTML(name)}"
        placeholder="${escapeHTML(placeholder)}"
        rows="4"
        required
      ></textarea>
    </label>
  `;
}

function productResult() {
  return `
    <div class="product-result" aria-live="polite">
      Your results will appear here.
    </div>
  `;
}

function statCard(number, label) {
  return `
    <div class="product-stat">
      <strong>${escapeHTML(number)}</strong>
      <span>${escapeHTML(label)}</span>
    </div>
  `;
}

// ==========================================
// EDUNOVA
// ==========================================

function renderEduNova() {
  const content = `
    <div class="product-grid">

      ${productPanel(
        "Chapter Explainer",
        "Understand any topic with AI.",
        `
          <form data-ai-form="edunova-explain">
            ${productInput(
              "Chapter or topic",
              "topic",
              "Enter your chapter name"
            )}

            ${productTextarea(
              "What do you want to understand?",
              "details",
              "Enter a topic or question..."
            )}

            <button class="product-action" type="submit">
              Explain with AI
            </button>
          </form>
          ${productResult()}
        `
      )}

      ${productPanel(
        "Smart Notes",
        "Turn long text into organised notes.",
        `
          <form data-ai-form="edunova-notes">
            ${productTextarea(
              "Paste your lesson or text",
              "content",
              "Paste your study material here..."
            )}

            <button class="product-action" type="submit">
              Create Notes
            </button>
          </form>
          ${productResult()}
        `
      )}

      ${productPanel(
        "Quiz Generator",
        "Test your understanding.",
        `
          <form data-ai-form="edunova-quiz">
            ${productInput(
              "Topic",
              "topic",
              "Enter a topic"
            )}

            <button class="product-action" type="submit">
              Generate Quiz
            </button>
          </form>
          ${productResult()}
        `
      )}

      ${productPanel(
        "Study Planner",
        "Create a simple study plan.",
        `
          <form data-local-form="study-plan">
            ${productInput(
              "Subject",
              "subject",
              "e.g. Science"
            )}

            ${productInput(
              "Topic",
              "topic",
              "What do you need to study?"
            )}

            ${productInput(
              "Study date",
              "date",
              ""
            )}

            <button class="product-action" type="submit">
              Add to Study Plan
            </button>
          </form>

          <div class="product-result" id="studyPlanResult">
            Your study plan will appear here.
          </div>
        `
      )}

    </div>
  `;

  return productDashboard(
    "Welcome to EduNova",
    "Learn smarter. Understand better. Prepare with confidence.",
    content
  );
}

// ==========================================
// CLIPFORGE
// ==========================================

function renderClipForge() {
  const content = `
    <div class="product-grid">

      ${productPanel(
        "Video Idea Generator",
        "Find ideas for your next video.",
        `
          <form data-ai-form="clipforge-ideas">
            ${productInput(
              "Niche",
              "niche",
              "e.g. Motivation, gaming, education"
            )}

            ${productInput(
              "Platform",
              "platform",
              "e.g. YouTube Shorts"
            )}

            <button class="product-action" type="submit">
              Generate Ideas
            </button>
          </form>
          ${productResult()}
        `
      )}

      ${productPanel(
        "AI Script Writer",
        "Create a script for your video.",
        `
          <form data-ai-form="clipforge-script">
            ${productInput(
              "Video topic",
              "topic",
              "Enter your video idea"
            )}

            ${productInput(
              "Video length",
              "length",
              "e.g. 45 seconds"
            )}

            ${productInput(
              "Style",
              "style",
              "e.g. Cinematic, motivational"
            )}

            <button class="product-action" type="submit">
              Write Script
            </button>
          </form>
          ${productResult()}
        `
      )}

      ${productPanel(
        "Title and Description",
        "Prepare your video's publishing text.",
        `
          <form data-ai-form="clipforge-metadata">
            ${productTextarea(
              "Video summary",
              "summary",
              "Describe your video..."
            )}

            <button class="product-action" type="submit">
              Generate Metadata
            </button>
          </form>
          ${productResult()}
        `
      )}

      ${productPanel(
        "Storyboard Creator",
        "Break your script into visual scenes.",
        `
          <form data-ai-form="clipforge-storyboard">
            ${productTextarea(
              "Video script",
              "script",
              "Paste your video script..."
            )}

            <button class="product-action" type="submit">
              Create Storyboard
            </button>
          </form>
          ${productResult()}
        `
      )}

    </div>
  `;

  return productDashboard(
    "Welcome to ClipForge",
    "From your first idea to a complete video plan.",
    content
  );
}

// ==========================================
// MONEYMAP
// ==========================================

function renderMoneyMap() {
  const transactions = readStore("transactions", []);

  const totalIncome = transactions
    .filter(item => item.type === "income")
    .reduce((sum, item) => sum + Number(item.amount || 0), 0);

  const totalExpense = transactions
    .filter(item => item.type === "expense")
    .reduce((sum, item) => sum + Number(item.amount || 0), 0);

  const balance = totalIncome - totalExpense;

  const transactionRows = transactions.length
    ? transactions.map(item => `
        <div class="product-list">
          <span>${escapeHTML(item.title)}</span>
          <strong>
            ${item.type === "income" ? "+" : "-"}
            ${escapeHTML(item.amount)}
          </strong>
        </div>
      `).join("")
    : `<p>No transactions added yet.</p>`;

  const content = `
    <div class="product-grid">

      ${productPanel(
        "Your Overview",
        "A simple view of your recorded transactions.",
        `
          <div class="product-grid">
            ${statCard(totalIncome.toFixed(2), "Income")}
            ${statCard(totalExpense.toFixed(2), "Expenses")}
            ${statCard(balance.toFixed(2), "Balance")}
          </div>
        `
      )}

      ${productPanel(
        "Add Transaction",
        "Record an income or expense.",
        `
          <form data-local-form="transaction">
            ${productInput(
              "Transaction name",
              "title",
              "e.g. Pocket money"
            )}

            ${productInput(
              "Amount",
              "amount",
              "Enter amount"
            )}

            <label class="product-field">
              <span>Transaction type</span>
              <select name="type" required>
                <option value="income">Income</option>
                <option value="expense">Expense</option>
              </select>
            </label>

            <button class="product-action" type="submit">
              Save Transaction
            </button>
          </form>
        `
      )}

      ${productPanel(
        "Recent Transactions",
        "Your locally saved transaction list.",
        `
          <div id="transactionList">
            ${transactionRows}
          </div>
        `
      )}

      ${productPanel(
        "Money Tips",
        "Learn basic money management.",
        `
          <form data-ai-form="moneymap-tips">
            ${productTextarea(
              "Your question",
              "question",
              "Ask about budgeting or saving..."
            )}

            <button class="product-action" type="submit">
              Get Money Tips
            </button>
          </form>
          ${productResult()}
        `
      )}

    </div>
  `;

  return productDashboard(
    "Welcome to MoneyMap",
    "Understand your spending and build better money habits.",
    content
  );
}

// ==========================================
// END OF PART 1
// PART 2 CONTINUES BELOW THIS LINE
// ==========================================

/* ==========================================
   NEXORA AI — MAIN APPLICATION
   PART 2 OF 3
   ========================================== */

// ==========================================
// PORTIFY
// ==========================================

function renderPortify() {
  const portfolio = readStore("portfolio", {
    name: "",
    bio: "",
    skills: "",
    projects: ""
  });

  const content = `
    <div class="product-grid">

      ${productPanel(
        "Portfolio Builder",
        "Create a simple personal portfolio.",
        `
          <form data-local-form="portfolio">
            ${productInput("Your name", "name", "Enter your name")}

            ${productTextarea(
              "About you",
              "bio",
              "Write a short introduction"
            )}

            ${productInput(
              "Your skills",
              "skills",
              "e.g. Editing, coding, design"
            )}

            ${productTextarea(
              "Your projects",
              "projects",
              "Describe your projects"
            )}

            <button class="product-action" type="submit">
              Save Portfolio
            </button>
          </form>
        `
      )}

      ${productPanel(
        "Portfolio Preview",
        "Preview your saved information.",
        `
          <div class="product-result" id="portfolioPreview">
            <h3>${escapeHTML(portfolio.name || "Your Name")}</h3>
            <p>${escapeHTML(portfolio.bio || "Your introduction will appear here.")}</p>
            <p><strong>Skills:</strong> ${escapeHTML(portfolio.skills || "Not added yet")}</p>
            <p><strong>Projects:</strong> ${escapeHTML(portfolio.projects || "Not added yet")}</p>
          </div>
        `
      )}

      ${productPanel(
        "Improve My Portfolio",
        "Get suggestions to improve your profile.",
        `
          <form data-ai-form="portify-improve">
            ${productTextarea(
              "Your portfolio details",
              "details",
              "Paste your portfolio details..."
            )}

            <button class="product-action" type="submit">
              Get Suggestions
            </button>
          </form>
          ${productResult()}
        `
      )}

    </div>
  `;

  return productDashboard(
    "Welcome to Portify",
    "Build your online identity and showcase your work.",
    content
  );
}

// ==========================================
// DESIGNDECK
// ==========================================

function renderDesignDeck() {
  const content = `
    <div class="product-grid">

      ${productPanel(
        "Design Idea Generator",
        "Generate creative design concepts.",
        `
          <form data-ai-form="designdeck-ideas">
            ${productInput(
              "Design type",
              "type",
              "e.g. YouTube thumbnail"
            )}

            ${productInput(
              "Topic or theme",
              "theme",
              "Describe your design idea"
            )}

            <button class="product-action" type="submit">
              Generate Ideas
            </button>
          </form>
          ${productResult()}
        `
      )}

      ${productPanel(
        "Logo Concept",
        "Plan a logo for your brand.",
        `
          <form data-ai-form="designdeck-logo">
            ${productInput(
              "Brand name",
              "brand",
              "Enter your brand name"
            )}

            ${productInput(
              "Brand style",
              "style",
              "e.g. Minimal, futuristic"
            )}

            ${productInput(
              "Preferred colours",
              "colors",
              "e.g. Purple and blue"
            )}

            <button class="product-action" type="submit">
              Create Logo Concept
            </button>
          </form>
          ${productResult()}
        `
      )}

      ${productPanel(
        "Thumbnail Planner",
        "Plan an engaging video thumbnail.",
        `
          <form data-ai-form="designdeck-thumbnail">
            ${productInput(
              "Video title",
              "title",
              "Enter your video title"
            )}

            ${productInput(
              "Video category",
              "category",
              "e.g. Gaming, education"
            )}

            <button class="product-action" type="submit">
              Plan Thumbnail
            </button>
          </form>
          ${productResult()}
        `
      )}

      ${productPanel(
        "Colour Palette",
        "Find colours that work together.",
        `
          <form data-ai-form="designdeck-colors">
            ${productInput(
              "Design theme",
              "theme",
              "e.g. Futuristic technology"
            )}

            <button class="product-action" type="submit">
              Suggest Colours
            </button>
          </form>
          ${productResult()}
        `
      )}

    </div>
  `;

  return productDashboard(
    "Welcome to DesignDeck",
    "Turn your creative ideas into organised design concepts.",
    content
  );
}

// ==========================================
// TASKFLOW
// ==========================================

function renderTaskFlow() {
  const tasks = readStore("tasks", []);

  const taskRows = tasks.length
    ? tasks.map((task, index) => `
        <div class="product-list">
          <label>
            <input
              type="checkbox"
              data-task-check="${index}"
              ${task.done ? "checked" : ""}
            >
            <span>${escapeHTML(task.title)}</span>
          </label>
          <button
            type="button"
            data-task-delete="${index}"
            aria-label="Delete task"
          >✕</button>
        </div>
      `).join("")
    : "<p>No tasks added yet.</p>";

  const completed = tasks.filter(task => task.done).length;

  const content = `
    <div class="product-grid">

      ${productPanel(
        "Task Overview",
        "Keep track of your daily progress.",
        `
          <div class="product-grid">
            ${statCard(tasks.length, "Total tasks")}
            ${statCard(completed, "Completed")}
            ${statCard(tasks.length - completed, "Remaining")}
          </div>
        `
      )}

      ${productPanel(
        "My Tasks",
        "Add tasks and mark them complete.",
        `
          <form data-local-form="task">
            ${productInput(
              "Task name",
              "title",
              "What do you need to do?"
            )}

            <button class="product-action" type="submit">
              Add Task
            </button>
          </form>

          <div id="taskList">
            ${taskRows}
          </div>
        `
      )}

      ${productPanel(
        "AI Routine Planner",
        "Generate a routine based on your goals.",
        `
          <form data-ai-form="taskflow-routine">
            ${productTextarea(
              "Your goals and activities",
              "details",
              "Describe what you need to plan..."
            )}

            <button class="product-action" type="submit">
              Create Routine
            </button>
          </form>
          ${productResult()}
        `
      )}

      ${productPanel(
        "Focus Timer",
        "Use a simple focus countdown.",
        `
          <div class="product-result">
            <h2 id="focusTimer">25:00</h2>

            <button
              class="product-action"
              type="button"
              data-action="timer-start"
            >Start</button>

            <button
              class="product-action"
              type="button"
              data-action="timer-pause"
            >Pause</button>

            <button
              class="product-action"
              type="button"
              data-action="timer-reset"
            >Reset</button>
          </div>
        `
      )}

    </div>
  `;

  return productDashboard(
    "Welcome to TaskFlow",
    "Organise your day, complete your tasks and stay focused.",
    content
  );
}

// ==========================================
// GAMESPHERE
// ==========================================

function renderGameSphere() {
  const content = `
    <div class="product-grid">

      ${productPanel(
        "Gaming Guide",
        "Get helpful information about a game.",
        `
          <form data-ai-form="gamesphere-guide">
            ${productInput(
              "Game name",
              "game",
              "Enter a game name"
            )}

            ${productTextarea(
              "What do you need help with?",
              "question",
              "Ask for tips, strategies or beginner guidance..."
            )}

            <button class="product-action" type="submit">
              Get Gaming Guide
            </button>
          </form>
          ${productResult()}
        `
      )}

      ${productPanel(
        "Gaming Profile",
        "Create a simple gaming profile.",
        `
          <form data-local-form="gaming-profile">
            ${productInput(
              "Player name",
              "player",
              "Your gaming username"
            )}

            ${productInput(
              "Favourite game",
              "game",
              "Enter your favourite game"
            )}

            ${productInput(
              "Gaming platform",
              "platform",
              "e.g. PC, Mobile, Console"
            )}

            <button class="product-action" type="submit">
              Save Profile
            </button>
          </form>
          <div class="product-result" id="gamingProfileResult">
            Your profile will appear here.
          </div>
        `
      )}

      ${productPanel(
        "Gaming Recommendations",
        "Find games based on your interests.",
        `
          <form data-ai-form="gamesphere-recommend">
            ${productTextarea(
              "Your preferences",
              "preferences",
              "Describe the games you enjoy..."
            )}

            <button class="product-action" type="submit">
              Recommend Games
            </button>
          </form>
          ${productResult()}
        `
      )}

      ${productPanel(
        "Gaming Quiz",
        "Test your gaming knowledge.",
        `
          <form data-ai-form="gamesphere-quiz">
            ${productInput(
              "Game or gaming topic",
              "topic",
              "Enter a game or topic"
            )}

            <button class="product-action" type="submit">
              Generate Quiz
            </button>
          </form>
          ${productResult()}
        `
      )}

    </div>
  `;

  return productDashboard(
    "Welcome to GameSphere",
    "Explore games, improve your knowledge and discover new experiences.",
    content
  );
}

// ==========================================
// PIXELMARKET
// ==========================================

function renderPixelMarket() {
  const items = readStore("marketItems", [
    {
      name: "Study Planner",
      category: "Education",
      description: "A simple planner for organising study sessions."
    },
    {
      name: "Content Calendar",
      category: "Creator Tools",
      description: "Plan your upcoming video content."
    },
    {
      name: "Thumbnail Checklist",
      category: "Design",
      description: "A checklist for planning video thumbnails."
    },
    {
      name: "Daily Task Template",
      category: "Productivity",
      description: "Organise your daily activities."
    }
  ]);

  const itemRows = items.map((item, index) => `
    <div class="product-panel">
      <h3>${escapeHTML(item.name)}</h3>
      <p>${escapeHTML(item.description)}</p>
      <span>${escapeHTML(item.category)}</span>
      <button
        class="product-action"
        type="button"
        data-market-save="${index}"
      >
        Save Item
      </button>
    </div>
  `).join("");

  const content = `
    <div class="product-grid">

      ${productPanel(
        "Explore Digital Resources",
        "Browse example digital resources.",
        `<div id="marketItems">${itemRows}</div>`
      )}

      ${productPanel(
        "Saved Items",
        "Your locally saved resources.",
        `
          <div id="savedMarketItems">
            <p>No saved items yet.</p>
          </div>
        `
      )}

      ${productPanel(
        "Product Idea Generator",
        "Create ideas for digital products.",
        `
          <form data-ai-form="pixelmarket-ideas">
            ${productInput(
              "Product category",
              "category",
              "e.g. Study templates"
            )}

            ${productTextarea(
              "Your idea",
              "details",
              "Describe what you want to create..."
            )}

            <button class="product-action" type="submit">
              Generate Product Ideas
            </button>
          </form>
          ${productResult()}
        `
      )}

    </div>
  `;

  return productDashboard(
    "Welcome to PixelMarket",
    "Discover and organise useful digital resources.",
    content
  );
}

// ==========================================
// PRODUCT RENDERER REGISTRY
// ==========================================

const renderers = {
  edunova: renderEduNova,
  clipforge: renderClipForge,
  moneymap: renderMoneyMap,
  portify: renderPortify,
  designdeck: renderDesignDeck,
  taskflow: renderTaskFlow,
  gamesphere: renderGameSphere,
  pixelmarket: renderPixelMarket
};

// ==========================================
// OPEN PRODUCT
// ==========================================

function openProduct(productId) {
  const product = products[productId];
  const renderer = renderers[productId];

  if (!product || !renderer || !productWorkspace) {
    showToast("This workspace is not available.");
    return;
  }

  activeProduct = productId;

  closeSidebar();
  clearActiveNavigation();
  showSection(productSection);

  if (productHeading) {
    productHeading.textContent = product.icon + " " + product.name;
  }

  if (productDescription) {
    productDescription.textContent = product.description;
  }

  productWorkspace.innerHTML = renderer();

  document
    .querySelector(`[data-product="${productId}"]`)
    ?.classList.add("active");

  if (modeLabel) {
    modeLabel.textContent = product.name;
  }
}

// ==========================================
// AI INSTRUCTIONS
// ==========================================

const aiInstructions = {
  "edunova-explain":
    "Explain the supplied school topic clearly. Use simple language, headings and examples.",

  "edunova-notes":
    "Convert the supplied lesson into organised study notes with headings and key points.",

  "edunova-quiz":
    "Create a useful quiz about the supplied topic. Include questions and an answer key.",

  "clipforge-ideas":
    "Generate original video ideas suitable for the supplied niche and platform.",

  "clipforge-script":
    "Write a complete video script with a strong opening, clear scenes and a memorable ending.",

  "clipforge-metadata":
    "Create an engaging video title, description and relevant tags from the supplied summary.",

  "clipforge-storyboard":
    "Turn the supplied script into a scene-by-scene storyboard. Include visual direction and narration.",

  "moneymap-tips":
    "Explain basic budgeting and saving concepts in an educational way. Do not request private financial information.",

  "portify-improve":
    "Review the supplied portfolio information and suggest practical improvements.",

  "designdeck-ideas":
    "Generate creative design concepts based on the supplied design type and theme.",

  "designdeck-logo":
    "Create a detailed written logo concept including symbol, typography and colour direction.",

  "designdeck-thumbnail":
    "Create a practical YouTube thumbnail layout concept with text, visual focus and composition.",

  "designdeck-colors":
    "Suggest a coordinated colour palette and explain how to use each colour.",

  "taskflow-routine":
    "Create a realistic and balanced routine based on the supplied goals and activities.",

  "gamesphere-guide":
    "Provide a helpful gaming guide for the supplied game and question.",

  "gamesphere-recommend":
    "Recommend games based on the user's preferences and explain why each may be suitable.",

  "gamesphere-quiz":
    "Create a gaming quiz about the supplied topic and include the answers.",

  "pixelmarket-ideas":
    "Generate practical digital product ideas based on the supplied category and description."
};

// ==========================================
// END OF PART 2
// PART 3 CONTINUES BELOW THIS LINE
// ==========================================

/* ==========================================
   NEXORA AI — MAIN APPLICATION
   PART 3 OF 3
   ========================================== */

// ==========================================
// AI FORM HANDLER
// ==========================================

async function handleAIForm(form) {
  const type = form.dataset.aiForm;
  const instruction = aiInstructions[type];

  if (!instruction) {
    showToast("This AI tool is not available yet.");
    return;
  }

  const resultBox = form.parentElement.querySelector(".product-result");

  const formData = new FormData(form);
  const details = Array.from(formData.entries())
    .map(([key, value]) => `${key}: ${value}`)
    .join("\n");

  const request = `
${instruction}

User information:
${details}

Provide a clear, organised and useful response.
`;

  const submitButton = form.querySelector('[type="submit"]');

  if (submitButton) {
    submitButton.disabled = true;
    submitButton.textContent = "Generating...";
  }

  if (resultBox) {
    resultBox.textContent = "NEXORA is working on your request...";
  }

  try {
    const answer = await askAI(request);

    if (resultBox) {
      resultBox.textContent = answer;
    }
  } catch (error) {
    console.error(error);

    if (resultBox) {
      resultBox.textContent =
        "Something went wrong. Please try again.";
    }
  } finally {
    if (submitButton) {
      submitButton.disabled = false;
      submitButton.textContent = "Generate";
    }
  }
}

// ==========================================
// LOCAL FORM HANDLER
// ==========================================

function handleLocalForm(form) {
  const type = form.dataset.localForm;
  const data = Object.fromEntries(new FormData(form).entries());

  if (type === "transaction") {
    const amount = Number(data.amount);

    if (!Number.isFinite(amount) || amount <= 0) {
      showToast("Enter a valid amount.");
      return;
    }

    const transactions = readStore("transactions", []);

    transactions.unshift({
      title: data.title,
      amount: amount,
      type: data.type,
      date: new Date().toLocaleDateString()
    });

    saveStore("transactions", transactions);
    showToast("Transaction saved.");
    openProduct("moneymap");
    return;
  }

  if (type === "task") {
    const tasks = readStore("tasks", []);

    tasks.push({
      title: data.title,
      done: false
    });

    saveStore("tasks", tasks);
    showToast("Task added.");
    openProduct("taskflow");
    return;
  }

  if (type === "portfolio") {
    saveStore("portfolio", {
      name: data.name,
      bio: data.bio,
      skills: data.skills,
      projects: data.projects
    });

    showToast("Portfolio saved.");
    openProduct("portify");
    return;
  }

  if (type === "study-plan") {
    const plans = readStore("studyPlans", []);

    plans.push({
      subject: data.subject,
      topic: data.topic,
      date: data.date
    });

    saveStore("studyPlans", plans);

    const result = $("#studyPlanResult");

    if (result) {
      result.innerHTML = `
        <strong>Study plan saved!</strong>
        <p>${escapeHTML(data.subject)}</p>
        <p>${escapeHTML(data.topic)}</p>
        <p>${escapeHTML(data.date)}</p>
      `;
    }

    showToast("Study plan saved.");
    form.reset();
    return;
  }

  if (type === "gaming-profile") {
    saveStore("gamingProfile", data);

    const result = $("#gamingProfileResult");

    if (result) {
      result.innerHTML = `
        <h3>${escapeHTML(data.player)}</h3>
        <p>Favourite game: ${escapeHTML(data.game)}</p>
        <p>Platform: ${escapeHTML(data.platform)}</p>
      `;
    }

    showToast("Gaming profile saved.");
    form.reset();
    return;
  }
}

// ==========================================
// TASK ACTIONS
// ==========================================

function toggleTask(index, checked) {
  const tasks = readStore("tasks", []);

  if (!tasks[index]) return;

  tasks[index].done = checked;
  saveStore("tasks", tasks);
  openProduct("taskflow");
}

function deleteTask(index) {
  const tasks = readStore("tasks", []);

  if (!tasks[index]) return;

  tasks.splice(index, 1);
  saveStore("tasks", tasks);
  openProduct("taskflow");
}

// ==========================================
// PIXELMARKET ACTIONS
// ==========================================

function saveMarketItem(index) {
  const items = readStore("marketItems", [
    {
      name: "Study Planner",
      category: "Education",
      description: "A simple planner for organising study sessions."
    },
    {
      name: "Content Calendar",
      category: "Creator Tools",
      description: "Plan your upcoming video content."
    },
    {
      name: "Thumbnail Checklist",
      category: "Design",
      description: "A checklist for planning video thumbnails."
    },
    {
      name: "Daily Task Template",
      category: "Productivity",
      description: "Organise your daily activities."
    }
  ]);

  const item = items[index];

  if (!item) return;

  const saved = readStore("savedMarketItems", []);

  if (saved.some(savedItem => savedItem.name === item.name)) {
    showToast("This item is already saved.");
    return;
  }

  saved.push(item);
  saveStore("savedMarketItems", saved);

  const savedContainer = $("#savedMarketItems");

  if (savedContainer) {
    savedContainer.innerHTML = saved.map(savedItem => `
      <div class="product-list">
        <strong>${escapeHTML(savedItem.name)}</strong>
        <span>${escapeHTML(savedItem.category)}</span>
      </div>
    `).join("");
  }

  showToast("Item saved.");
}

// ==========================================
// FOCUS TIMER
// ==========================================

let timerSeconds = 25 * 60;
let timerInterval = null;

function updateTimerDisplay() {
  const display = $("#focusTimer");

  if (!display) return;

  const minutes = Math.floor(timerSeconds / 60);
  const seconds = timerSeconds % 60;

  display.textContent =
    `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function startTimer() {
  if (timerInterval) return;

  timerInterval = setInterval(() => {
    if (timerSeconds > 0) {
      timerSeconds--;
      updateTimerDisplay();
    } else {
      pauseTimer();
      showToast("Focus session complete!");
    }
  }, 1000);
}

function pauseTimer() {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
}

function resetTimer() {
  pauseTimer();
  timerSeconds = 25 * 60;
  updateTimerDisplay();
}

// ==========================================
// PROFILE
// ==========================================

function updateProfileDisplay() {
  const profile = readStore("profile", {
    username: "NEXORA User",
    bio: "Welcome to my NEXORA profile."
  });

  const sidebarUsername = $("#sidebarUsername");
  const profileDisplayName = $("#profileDisplayName");
  const profileHandle = $("#profileHandle");
  const profileBio = $("#profileBio");

  if (sidebarUsername) {
    sidebarUsername.textContent = profile.username;
  }

  if (profileDisplayName) {
    profileDisplayName.textContent = profile.username;
  }

  if (profileHandle) {
    profileHandle.textContent =
      "@" + profile.username.toLowerCase().replace(/\s+/g, "");
  }

  if (profileBio) {
    profileBio.textContent = profile.bio;
  }
}

function openProfile() {
  closeSidebar();
  clearActiveNavigation();
  showSection(profileSection);
  updateProfileDisplay();
}

function openProfileEditor() {
  const profile = readStore("profile", {
    username: "NEXORA User",
    bio: "Welcome to my NEXORA profile."
  });

  if (usernameInput) {
    usernameInput.value = profile.username;
  }

  if (bioInput) {
    bioInput.value = profile.bio;
  }

  if (profileModal) {
    profileModal.hidden = false;
    profileModal.classList.add("open");
  }
}

function closeProfileEditor() {
  if (!profileModal) return;

  profileModal.classList.remove("open");
  profileModal.hidden = true;
}

function saveProfile() {
  const username = usernameInput?.value.trim();
  const bio = bioInput?.value.trim();

  if (!username) {
    showToast("Please enter a username.");
    return;
  }

  saveStore("profile", {
    username,
    bio: bio || "Welcome to my NEXORA profile."
  });

  updateProfileDisplay();
  closeProfileEditor();

  showToast("Profile updated.");
}

// ==========================================
// SIDEBAR
// ==========================================

function toggleSidebar() {
  const sidebar = $("#sidebar");
  const overlay = $("#sidebarOverlay");
  const menuBtn = $("#menuBtn");

  if (!sidebar) return;

  const isOpen = sidebar.classList.toggle("open");

  if (overlay) {
    overlay.hidden = !isOpen;
    overlay.classList.toggle("show", isOpen);
  }

  menuBtn?.setAttribute("aria-expanded", String(isOpen));
}

// ==========================================
// MAIN EVENT LISTENERS
// ==========================================

// Chat send button
sendBtn?.addEventListener("click", sendMessage);

// Enter to send, Shift + Enter for a new line
promptBox?.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    sendMessage();
  }
});

// Navigation buttons
document.addEventListener("click", (event) => {
  const modeButton = event.target.closest("[data-mode]");

  if (modeButton) {
    setMode(modeButton.dataset.mode);
    return;
  }

  const productButtonElement = event.target.closest("[data-product]");

  if (productButtonElement) {
    openProduct(productButtonElement.dataset.product);
    return;
  }

  const actionButton = event.target.closest("[data-action]");

  if (actionButton) {
    const action = actionButton.dataset.action;

    if (action === "timer-start") startTimer();
    if (action === "timer-pause") pauseTimer();
    if (action === "timer-reset") resetTimer();

    return;
  }

  const deleteButton = event.target.closest("[data-task-delete]");

  if (deleteButton) {
    deleteTask(Number(deleteButton.dataset.taskDelete));
    return;
  }

  const marketButton = event.target.closest("[data-market-save]");

  if (marketButton) {
    saveMarketItem(Number(marketButton.dataset.marketSave));
  }
});

// Product form submissions
document.addEventListener("submit", (event) => {
  const form = event.target;

  if (form.matches("[data-ai-form]")) {
    event.preventDefault();
    handleAIForm(form);
    return;
  }

  if (form.matches("[data-local-form]")) {
    event.preventDefault();
    handleLocalForm(form);
  }
});

// Task checkbox changes
document.addEventListener("change", (event) => {
  const checkbox = event.target.closest("[data-task-check]");

  if (checkbox) {
    toggleTask(
      Number(checkbox.dataset.taskCheck),
      checkbox.checked
    );
  }
});

// Sidebar controls
$("#menuBtn")?.addEventListener("click", toggleSidebar);
$("#sidebarOverlay")?.addEventListener("click", closeSidebar);

// Profile controls
$("#profileBtn")?.addEventListener("click", openProfile);
$("#topProfileBtn")?.addEventListener("click", openProfile);

$("#editProfileBtn")?.addEventListener("click", openProfileEditor);
$("#closeProfileModal")?.addEventListener("click", closeProfileEditor);
$("#saveProfileBtn")?.addEventListener("click", saveProfile);

// Close overlays with Escape
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    closeSidebar();
    closeProfileEditor();
  }
});

// ==========================================
// APPLICATION STARTUP
// ==========================================

function initializeNexora() {
  updateProfileDisplay();

  showSection(chatSection);

  if (modeLabel) {
    modeLabel.textContent = modeNames.chat;
  }

  closeSidebar();
  updateTimerDisplay();

  console.log("NEXORA AI initialized successfully.");
}

initializeNexora();

// ==========================================
// END OF NEXORA AI APP.JS
// ==========================================
