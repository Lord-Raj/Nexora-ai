
const $ = (selector) => document.querySelector(selector);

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
const profileModal = $("#profileModal");

let mode = "chat";
let history = [];
let activeProduct = null;

const modeNames = {
  chat: "AI Chat",
  writer: "AI Writer",
  summarizer: "Summarizer",
  study: "Study Assistant",
  coding: "Coding Helper"
};

const products = {
  edunova: {
    name: "EduNova", icon: "🎓",
    description: "Your intelligent learning and education workspace."
  },
  clipforge: {
    name: "ClipForge", icon: "🎬",
    description: "Your AI-powered video creation workspace."
  },
  moneymap: {
    name: "MoneyMap", icon: "💰",
    description: "Organise your budget, expenses and savings goals."
  },
  portify: {
    name: "Portify", icon: "💼",
    description: "Create and showcase your personal portfolio."
  },
  designdeck: {
    name: "DesignDeck", icon: "🎨",
    description: "Your creative studio for digital designs."
  },
  taskflow: {
    name: "TaskFlow", icon: "✓",
    description: "Organise your tasks, goals and daily routines."
  },
  gamesphere: {
    name: "GameSphere", icon: "🎮",
    description: "Explore gaming guides and gaming resources."
  },
  pixelmarket: {
    name: "PixelMarket", icon: "🛍",
    description: "Discover and organise digital products."
  }
};

function showToast(message) {
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2600);
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function readStore(key, fallback = []) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return value ?? fallback;
  } catch {
    return fallback;
  }
}

function saveStore(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    showToast("Could not save data on this device.");
    return false;
  }
}

function showSection(section) {
  chatSection.hidden = section !== "chat";
  productSection.hidden = section !== "product";
  profileSection.hidden = section !== "profile";
}

function clearActiveNavigation() {
  document.querySelectorAll(".tool-link").forEach(button => {
    button.classList.remove("active");
  });
}

function closeSidebar() {
  $("#sidebar")?.classList.remove("open");
}

function setMode(nextMode) {
  mode = modeNames[nextMode] ? nextMode : "chat";
  showSection("chat");
  clearActiveNavigation();

  modeLabel.textContent = modeNames[mode];

  document.querySelector(
    `.tool-link[data-mode="${mode}"]`
  )?.classList.add("active");

  const placeholders = {
    chat: "Message NEXORA...",
    writer: "What would you like me to write?",
    summarizer: "Paste the text you want summarized...",
    study: "What subject or topic are you studying?",
    coding: "Describe your coding question..."
  };

  promptBox.placeholder = placeholders[mode];
  closeSidebar();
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
  return {
    chat: "Answer helpfully, accurately and clearly.",
    writer: "Act as a skilled writing assistant. Follow the requested tone and format.",
    summarizer: "Summarize the provided text. Preserve key points and do not invent details.",
    study: "Act as a friendly study tutor. Explain simply with examples and encourage learning.",
    coding: "Act as a patient programming tutor. Explain code clearly and give beginner-friendly examples."
  }[selectedMode] || "Answer helpfully and clearly.";
}

async function askAI(message, instruction = "Answer helpfully and clearly.") {
  const response = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      message,
      mode: "chat",
      instruction
    })
  });

  const raw = await response.text();
  let data;

  try {
    data = raw ? JSON.parse(raw) : {};
  } catch {
    throw new Error(`Invalid server response (HTTP ${response.status}).`);
  }

  if (!response.ok) {
    throw new Error(data.error || `Request failed (HTTP ${response.status}).`);
  }

  if (!data.reply) {
    throw new Error(data.error || "The AI did not return a reply.");
  }

  return data.reply;
}

async function sendMessage(prefill) {
  const message = (
    typeof prefill === "string" ? prefill : promptBox.value
  ).trim();

  if (!message || sendBtn.disabled) return;

  welcome.hidden = true;
  addMessage("user", message);

  promptBox.value = "";
  promptBox.style.height = "auto";

  const waiting = addMessage("assistant", "NEXORA is thinking…");
  sendBtn.disabled = true;

  try {
    const reply = await askAI(message, modeInstruction(mode));
    waiting.textContent = reply;

    history.push(
      { role: "user", content: message },
      { role: "assistant", content: reply }
    );
  } catch (error) {
    waiting.textContent = `Sorry, I couldn't get a response. ${error.message}`;
    waiting.classList.add("error");
  } finally {
    sendBtn.disabled = false;
    promptBox.focus();
  }
}

// SHARED UI HELPERS

function panel(title, content) {
  return `
    <section class="product-panel">
      <h2>${title}</h2>
      ${content}
    </section>
  `;
}

function field(label, name, placeholder = "", type = "text") {
  return `
    <label>${label}</label>
    <input
      name="${name}"
      type="${type}"
      placeholder="${placeholder}"
      required
    >
  `;
}

function textarea(label, name, placeholder = "") {
  return `
    <label>${label}</label>
    <textarea name="${name}" placeholder="${placeholder}" required></textarea>
  `;
}

function button(label, action) {
  return `
    <button class="product-action" type="button" data-action="${action}">
      ${label}
    </button>
  `;
}

function resultBox(id) {
  return `<div class="product-result" id="${id}" hidden></div>`;
}

function dashboard(title, subtitle, content) {
  return `
    <div class="product-dashboard">
      <div class="product-welcome">
        <p class="eyebrow">NEXORA ECOSYSTEM</p>
        <h2>${title}</h2>
        <p>${subtitle}</p>
      </div>
      ${content}
    </div>
  `;
}

function aiPanel(title, description, action, fieldsHTML, resultId) {
  return panel(title, `
    <p>${description}</p>
    <form data-ai-form="${action}">
      ${fieldsHTML}
      <button class="product-action" type="submit">✦ Generate with AI</button>
    </form>
    ${resultBox(resultId)}
  `);
}

// PRODUCT DASHBOARDS

function renderEduNova() {
  return dashboard(
    "Your learning space",
    "Understand topics, prepare notes and practise smarter.",
    `
      ${aiPanel(
        "Chapter Explainer",
        "Get a simple explanation of any chapter or topic.",
        "explain",
        field("Subject", "subject", "e.g. Science") +
        field("Chapter or topic", "topic", "Enter your topic") +
        field("Grade", "grade", "e.g. Grade 8"),
        "eduResult"
      )}

      ${aiPanel(
        "Smart Notes",
        "Turn a topic into organised revision notes.",
        "notes",
        textarea("Topic or study material", "material", "Paste your text or topic"),
        "notesResult"
      )}

      ${aiPanel(
        "Practice Quiz",
        "Generate questions to test your understanding.",
        "quiz",
        field("Topic", "topic", "Enter a topic") +
        field("Number of questions", "count", "5", "number"),
        "quizResult"
      )}

      ${aiPanel(
        "Flashcards",
        "Create quick question-and-answer revision cards.",
        "flashcards",
        textarea("Topic or notes", "material", "Enter your study material"),
        "flashResult"
      )}

      ${panel("Study Planner", `
        <form data-local-form="studyplan">
          ${field("Subject", "subject", "e.g. Mathematics")}
          ${field("Study date", "date", "", "date")}
          ${field("Study duration (minutes)", "duration", "30", "number")}
          <button class="product-action">Add study session</button>
        </form>
        <div id="studyPlanList" class="product-list"></div>
      `)}
    `
  );
}

function renderClipForge() {
  return dashboard(
    "Create your next video",
    "Plan AI-assisted Shorts and video content.",
    `
      ${aiPanel(
        "Video Ideas",
        "Find content ideas for your channel.",
        "ideas",
        field("Niche", "niche", "e.g. Motivation, gaming, education") +
        field("Platform", "platform", "e.g. YouTube Shorts"),
        "clipIdeas"
      )}

      ${aiPanel(
        "Shorts Script Writer",
        "Generate a short-form video script with a hook and ending.",
        "script",
        field("Video topic", "topic", "What is your video about?") +
        field("Duration", "duration", "45–60 seconds") +
        field("Style", "style", "e.g. Animated motivational"),
        "clipScript"
      )}

      ${aiPanel(
        "Title, Description and Tags",
        "Prepare your video's publishing text.",
        "metadata",
        field("Video topic", "topic", "Enter your topic"),
        "clipMetadata"
      )}

      ${aiPanel(
        "Storyboard Planner",
        "Break a video into scenes and visual directions.",
        "storyboard",
        textarea("Video script or idea", "material", "Describe your video"),
        "clipStoryboard"
      )}

      <div class="product-notice">
        AI prepares your content. Review and edit videos yourself before uploading.
        NEXORA does not automatically publish to YouTube.
      </div>
    `
  );
}

function renderMoneyMap() {
  return dashboard(
    "Your money overview",
    "Track personal spending and practise budgeting. No bank connection required.",
    `
      <div class="product-grid">
        <div class="product-stat">
          <strong id="moneyIncome">₹0</strong>
          <span>Total income</span>
        </div>
        <div class="product-stat">
          <strong id="moneyExpense">₹0</strong>
          <span>Total expenses</span>
        </div>
        <div class="product-stat">
          <strong id="moneyBalance">₹0</strong>
          <span>Remaining balance</span>
        </div>
        <div class="product-stat">
          <strong id="moneyCount">0</strong>
          <span>Transactions</span>
        </div>
      </div>

      ${panel("Add a transaction", `
        <form data-local-form="transaction">
          <label>Type</label>
          <select name="type">
            <option value="income">Income</option>
            <option value="expense">Expense</option>
          </select>
          ${field("Description", "description", "e.g. Pocket money")}
          ${field("Amount (₹)", "amount", "100", "number")}
          <label>Category</label>
          <select name="category">
            <option>Education</option>
            <option>Food</option>
            <option>Travel</option>
            <option>Savings</option>
            <option>Other</option>
          </select>
          <button class="product-action">Save transaction</button>
        </form>
      `)}

      ${panel("Transaction history", `
        <div id="transactionList" class="product-list"></div>
      `)}

      <div class="product-notice">
        Your entries are stored locally in this browser. Do not enter bank
        credentials, card numbers or other sensitive financial information.
      </div>
    `
  );
}

function renderPortify() {
  return dashboard(
    "Build your portfolio",
    "Create a simple profile to showcase your skills and projects.",
    `
      ${panel("Portfolio editor", `
        <form data-local-form="portfolio">
          ${field("Your name", "name", "Your name")}
          ${field("Your role", "role", "e.g. Student, Designer")}
          ${textarea("About you", "about", "Write a short introduction")}
          ${field("Skills", "skills", "e.g. Editing, Coding, Design")}
          ${field("Project name", "project", "Your project")}
          ${textarea("Project description", "projectDescription", "Describe your project")}
          <button class="product-action">Save portfolio</button>
        </form>
      `)}

      ${panel("Portfolio preview", `
        <div id="portfolioPreview" class="product-result">
          Your portfolio preview will appear here.
        </div>
        <button class="product-action" data-action="downloadPortfolio">
          Download portfolio
        </button>
      `)}
    `
  );
}

function renderDesignDeck() {
  return dashboard(
    "Your creative studio",
    "Develop concepts for thumbnails, posters, logos and social posts.",
    `
      ${aiPanel(
        "Design Concept Generator",
        "Get a detailed creative direction for your design.",
        "design",
        field("Design type", "type", "e.g. YouTube thumbnail") +
        field("Topic or brand", "topic", "What is the design about?") +
        field("Style", "style", "e.g. Minimal, futuristic, cinematic") +
        field("Preferred colours", "colours", "e.g. Purple and blue"),
        "designResult"
      )}

      ${aiPanel(
        "Colour Palette Assistant",
        "Get colour combinations and their suggested uses.",
        "palette",
        field("Design theme", "theme", "e.g. Technology"),
        "paletteResult"
      )}

      ${aiPanel(
        "Typography Assistant",
        "Find suitable font styles and layout suggestions.",
        "typography",
        field("Design purpose", "purpose", "e.g. Poster, logo, thumbnail"),
        "typeResult"
      )}

      <div class="product-notice">
        DesignDeck currently generates design ideas and instructions.
        Direct image generation is not connected yet.
      </div>
    `
  );
}

function renderTaskFlow() {
  return dashboard(
    "Your productivity hub",
    "Manage tasks, routines and personal goals.",
    `
      ${panel("Add a task", `
        <form data-local-form="task">
          ${field("Task name", "task", "What needs to be done?")}
          ${field("Due date", "date", "", "date")}
          <button class="product-action">Add task</button>
        </form>
      `)}

      ${panel("My tasks", `
        <div id="taskList" class="product-list"></div>
      `)}

      ${panel("AI Routine Generator", `
        <form data-ai-form="routine">
          ${field("Main goal", "goal", "e.g. Organise my school day")}
          ${field("Available time", "time", "e.g. 3 hours")}
          ${textarea("Important activities", "activities", "List your activities")}
          <button class="product-action">✦ Create routine</button>
        </form>
        ${resultBox("routineResult")}
      `)}

      ${panel("Focus timer", `
        <p>Choose a focus session.</p>
        <select id="focusDuration">
          <option value="15">15 minutes</option>
          <option value="25" selected>25 minutes</option>
          <option value="30">30 minutes</option>
          <option value="45">45 minutes</option>
        </select>
        <h2 id="focusDisplay">25:00</h2>
        <button class="product-action" data-action="startTimer">Start</button>
        <button class="product-action" data-action="stopTimer">Reset</button>
      `)}
    `
  );
}

function renderGameSphere() {
  return dashboard(
    "Your gaming hub",
    "Explore gaming knowledge and get help with your favourite games.",
    `
      ${aiPanel(
        "Gaming Guide",
        "Get a beginner-friendly guide for a game.",
        "gameguide",
        field("Game", "game", "e.g. Minecraft, BGMI") +
        field("Topic", "topic", "e.g. Beginner tips, survival"),
        "gameGuideResult"
      )}

      ${aiPanel(
        "Strategy Assistant",
        "Understand game mechanics and develop fair strategies.",
        "strategy",
        field("Game", "game", "Enter game name") +
        field("Challenge", "challenge", "Describe the challenge"),
        "gameStrategyResult"
      )}

      ${aiPanel(
        "Game Recommendation",
        "Discover games based on your interests.",
        "recommend",
        field("Favourite genre", "genre", "e.g. Adventure, building") +
        field("Device", "device", "e.g. Android, PC"),
        "gameRecommendResult"
      )}

      <div class="product-notice">
        Gaming guides are AI-generated. Live gaming news, player statistics
        and multiplayer services are not connected yet.
      </div>
    `
  );
}

function renderPixelMarket() {
  return dashboard(
    "Your digital marketplace",
    "Create and organise a catalogue of digital products.",
    `
      ${panel("Add a product", `
        <form data-local-form="market">
          ${field("Product name", "name", "e.g. Study planner")}
          ${field("Category", "category", "e.g. Templates")}
          ${textarea("Description", "description", "Describe the product")}
          <button class="product-action">Add to catalogue</button>
        </form>
      `)}

      ${panel("My catalogue", `
        <div id="marketList" class="product-list"></div>
      `)}

      <div class="product-notice">
        This is a local catalogue manager. It does not process payments,
        sell products or manage customer orders.
      </div>
    `
  );
}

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

function openProduct(productId) {
  const product = products[productId];
  if (!product) return;

  activeProduct = productId;
  showSection("product");
  clearActiveNavigation();

  document.querySelector(
    `.tool-link[data-product="${productId}"]`
  )?.classList.add("active");

  modeLabel.textContent = product.name;
  productHeading.textContent = `${product.icon} ${product.name}`;
  productDescription.textContent = product.description;

  productWorkspace.innerHTML = renderers[productId]();

  closeSidebar();

  if (productId === "moneymap") renderTransactions();
  if (productId === "taskflow") renderTasks();
  if (productId === "edunova") renderStudyPlan();
  if (productId === "portify") renderPortfolio();
  if (productId === "pixelmarket") renderMarket();
}

// AI WORKSPACE ACTIONS

const aiInstructions = {
  explain: "Explain this school topic in simple, age-appropriate language. Use headings and examples.",
  notes: "Create clear, organised revision notes. Use headings and bullet points. Do not invent facts.",
  quiz: "Create a practice quiz. Include questions, multiple-choice options and an answer key at the end.",
  flashcards: "Create question-and-answer flashcards for revision.",
  ideas: "Generate original short-form video ideas with hooks and visual concepts.",
  script: "Write an original short-form video script with a strong hook, scene directions and a memorable ending.",
  metadata: "Create a YouTube title, description and relevant tags for this video.",
  storyboard: "Turn the supplied idea or script into a scene-b
