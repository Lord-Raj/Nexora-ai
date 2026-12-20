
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

const modeNames = {
  chat: "AI Chat",
  writer: "AI Writer",
  summarizer: "Summarizer",
  study: "Study Assistant",
  coding: "Coding Helper"
};

const products = {
  edunova: {
    name: "EduNova",
    description: "Your intelligent learning and education workspace.",
    icon: "🎓"
  },
  clipforge: {
    name: "ClipForge",
    description: "Your AI-powered video creation workspace.",
    icon: "🎬"
  },
  moneymap: {
    name: "MoneyMap",
    description: "Organise your budget, expenses and savings goals.",
    icon: "💰"
  },
  portify: {
    name: "Portify",
    description: "Create and showcase your personal portfolio.",
    icon: "💼"
  },
  designdeck: {
    name: "DesignDeck",
    description: "Your creative studio for digital designs.",
    icon: "🎨"
  },
  taskflow: {
    name: "TaskFlow",
    description: "Organise your tasks, goals and daily routines.",
    icon: "✓"
  },
  gamesphere: {
    name: "GameSphere",
    description: "Explore gaming guides, news and gaming resources.",
    icon: "🎮"
  },
  pixelmarket: {
    name: "PixelMarket",
    description: "Discover and organise digital products.",
    icon: "🛍"
  }
};

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");

  setTimeout(() => {
    toast.classList.remove("show");
  }, 2600);
}

function clearActiveNavigation() {
  document.querySelectorAll(".tool-link").forEach(button => {
    button.classList.remove("active");
  });
}

function closeSidebar() {
  $("#sidebar").classList.remove("open");
}

function showSection(section) {
  chatSection.hidden = section !== "chat";
  productSection.hidden = section !== "product";
  profileSection.hidden = section !== "profile";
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
  promptBox.focus();
}

function openProduct(productId) {
  const product = products[productId];

  if (!product) return;

  showSection("product");
  clearActiveNavigation();

  document.querySelector(
    `.tool-link[data-product="${productId}"]`
  )?.classList.add("active");

  modeLabel.textContent = product.name;
  productHeading.textContent = `${product.icon} ${product.name}`;
  productDescription.textContent = product.description;

  productWorkspace.innerHTML = `
    <div class="product-placeholder">
      <div class="orb">${product.icon}</div>
      <p class="eyebrow">NEXORA ECOSYSTEM</p>
      <h2>${product.name}</h2>
      <p>${product.description}</p>
      <p>This workspace is ready for development.</p>
      <p>Its tools and features will be added in upcoming updates.</p>
    </div>
  `;

  closeSidebar();
}

function openProfile() {
  showSection("profile");
  clearActiveNavigation();

  modeLabel.textContent = "User Profile";

  closeSidebar();
}

function modeInstruction(selectedMode) {
  const instructions = {
    chat: "Answer helpfully, accurately and clearly.",
    writer: "Act as a skilled writing assistant. Produce polished writing and follow the user's requested tone and format.",
    summarizer: "Summarize the text the user provides. Preserve key points and do not invent details. If no text is provided, ask them to paste it.",
    study: "Act as a friendly study tutor. Explain concepts simply, use examples and encourage learning.",
    coding: "Act as a patient programming tutor. Explain code clearly and provide safe, beginner-friendly examples."
  };

  return instructions[selectedMode] || instructions.chat;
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

  row.scrollIntoView({
    behavior: "smooth",
    block: "nearest"
  });

  return bubble;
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
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        message,
        mode,
        instruction: modeInstruction(mode)
      })
    });

    const raw = await response.text();

    let data;

    try {
      data = raw ? JSON.parse(raw) : {};
    } catch {
      throw new Error(
        `Server returned an invalid response (HTTP ${response.status}).`
      );
    }

    if (!response.ok) {
      throw new Error(
        data.error || `Request failed (HTTP ${response.status}).`
      );
    }

    if (!data.reply) {
      throw new Error(
        data.error || "The AI did not return a reply."
      );
    }

    waiting.textContent = data.reply;

    history.push(
      { role: "user", content: message },
      { role: "assistant", content: data.reply }
    );

  } catch (error) {
    waiting.textContent =
      `Sorry, I couldn't get a response. ${error.message} Check that the AI service is enabled in your hosting settings.`;

    waiting.classList.add("error");

  } finally {
    sendBtn.disabled = false;
    promptBox.focus();
  }
}

// AI TOOL NAVIGATION

document.querySelectorAll("[data-mode]").forEach(button => {
  button.addEventListener("click", () => {
    setMode(button.dataset.mode);
  });
});

// PRODUCT NAVIGATION

document.querySelectorAll("[data-product]").forEach(button => {
  button.addEventListener("click", () => {
    openProduct(button.dataset.product);
  });
});

// SUGGESTIONS

document.querySelectorAll(".suggestion").forEach(button => {
  button.addEventListener("click", () => {
    if (button.dataset.mode) {
      setMode(button.dataset.mode);
    }

    sendMessage(button.dataset.prompt);
  });
});

// CHAT CONTROLS

sendBtn.addEventListener("click", () => sendMessage());

promptBox.addEventListener("keydown", event => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    sendMessage();
  }
});

promptBox.addEventListener("input", () => {
  promptBox.style.height = "auto";

  promptBox.style.height =
    Math.min(promptBox.scrollHeight, 150) + "px";
});

$("#newChatBtn").addEventListener("click", () => {
  messages.replaceChildren();

  welcome.hidden = false;
  history = [];

  setMode("chat");
});

// MOBILE MENU

$("#menuBtn").addEventListener("click", () => {
  $("#sidebar").classList.toggle("open");
});

// PROFILE SYSTEM

const defaultProfile = {
  username: "NEXORA USER",
  bio: "Welcome to my NEXORA profile."
};

let profile = { ...defaultProfile };

try {
  const savedProfile = localStorage.getItem("nexora-profile");

  if (savedProfile) {
    const parsed = JSON.parse(savedProfile);

    if (
      parsed &&
      typeof parsed.username === "string" &&
      typeof parsed.bio === "string"
    ) {
      profile = {
        username: parsed.username,
        bio: parsed.bio
      };
    }
  }
} catch {
  showToast("Could not load saved profile.");
}

function updateProfileDisplay() {
  const username = profile.username || defaultProfile.username;

  $("#profileDisplayName").textContent = username;
  $("#sidebarUsername").textContent = username;
  $("#profileHandle").textContent =
    "@" + username.toLowerCase().replace(/[^a-z0-9_]/g, "_");

  $("#profileBio").textContent =
    profile.bio || defaultProfile.bio;

  $(".profile-avatar").textContent =
    username.charAt(0).toUpperCase();

  $("#topProfileBtn").textContent =
    username.charAt(0).toUpperCase();
}

function openEditProfile() {
  $("#usernameInput").value = profile.username;
  $("#bioInput").value = profile.bio;

  profileModal.hidden = false;
}

function closeEditProfile() {
  profileModal.hidden = true;
}

$("#profileBtn").addEventListener("click", openProfile);
$("#topProfileBtn").addEventListener("click", openProfile);

$("#editProfileBtn").addEventListener("click", openEditProfile);

$("#closeProfileModal").addEventListener(
  "click",
  closeEditProfile
);

profileModal.addEventListener("click", event => {
  if (event.target === profileModal) {
    closeEditProfile();
  }
});

$("#saveProfileBtn").addEventListener("click", () => {
  const username = $("#usernameInput").value.trim();
  const bio = $("#bioInput").value.trim();

  if (!username) {
    showToast("Please enter a username.");
    return;
  }

  if (username.length > 24) {
    showToast("Username must be 24 characters or fewer.");
    return;
  }

  profile = {
    username,
    bio: bio || defaultProfile.bio
  };

  try {
    localStorage.setItem(
      "nexora-profile",
      JSON.stringify(profile)
    );

    updateProfileDisplay();
    closeEditProfile();

    showToast("Profile updated successfully!");

  } catch {
    showToast("Could not save profile on this device.");
  }
});

// INITIALISE

updateProfileDisplay();
setMode("chat");
