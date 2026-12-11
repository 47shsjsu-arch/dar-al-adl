const nav = document.getElementById("nav");
document.getElementById("menuToggle").addEventListener("click", () => nav.classList.toggle("open"));
nav.querySelectorAll("a").forEach(a => a.addEventListener("click", () => nav.classList.remove("open")));
document.getElementById("year").textContent = new Date().getFullYear();

const panel = document.getElementById("chatPanel");
const launcher = document.getElementById("chatLauncher");
const openAssistant = document.getElementById("openAssistant");
const closeChat = document.getElementById("closeChat");
function showChat(){ panel.hidden = false; document.getElementById("chatInput").focus(); }
function hideChat(){ panel.hidden = true; }
launcher.addEventListener("click", showChat);
openAssistant.addEventListener("click", showChat);
closeChat.addEventListener("click", hideChat);

const chatForm = document.getElementById("chatForm");
const chatInput = document.getElementById("chatInput");
const chatMessages = document.getElementById("chatMessages");
const chatHistory = [];
let assistantMode = "legal_search";
const legalModeButton = document.getElementById("legalMode");
const documentModeButton = document.getElementById("documentMode");
const documentForm = document.getElementById("documentForm");
function setAssistantMode(mode) {
  assistantMode = mode;
  const isLegal = mode === "legal_search";
  legalModeButton.classList.toggle("active", isLegal);
  documentModeButton.classList.toggle("active", !isLegal);
  legalModeButton.setAttribute("aria-selected", String(isLegal));
  documentModeButton.setAttribute("aria-selected", String(!isLegal));
  documentForm.hidden = isLegal;
  chatForm.hidden = !isLegal;
  if (!isLegal) document.getElementById("documentFile").focus();
  else chatInput.focus();
}
legalModeButton.addEventListener("click", () => setAssistantMode("legal_search"));
documentModeButton.addEventListener("click", () => setAssistantMode("document"));

function addBubble(text, role) {
  const node = document.createElement("div");
  node.className = `bubble ${role}`;
  node.textContent = text;
  chatMessages.appendChild(node);
  chatMessages.scrollTop = chatMessages.scrollHeight;
  return node;
}

chatForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const question = chatInput.value.trim();
  if (!question) return;
  chatInput.value = "";
  addBubble(question, "user");
  chatHistory.push({ role: "user", content: question });

  const sendButton = chatForm.querySelector("button");
  sendButton.disabled = true;
  const waiting = addBubble("جارٍ البحث وإعداد الإجابة...", "assistant");

  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: chatHistory.slice(-10), mode: assistantMode })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "تعذر الاتصال بالمساعد.");
    waiting.textContent = data.reply;
    chatHistory.push({ role: "assistant", content: data.reply });
  } catch (error) {
    waiting.textContent = error.message;
  } finally {
    sendButton.disabled = false;
    chatInput.focus();
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }
});


documentForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const fileInput = document.getElementById("documentFile");
  const questionInput = document.getElementById("documentQuestion");
  const file = fileInput.files[0];
  if (!file) return;
  const formData = new FormData();
  formData.append("document", file);
  formData.append("question", questionInput.value.trim());
  addBubble(`طلب تحليل المستند: ${file.name}`, "user");
  const submitButton = documentForm.querySelector("button[type=submit]");
  submitButton.disabled = true;
  const waiting = addBubble("جارٍ قراءة المستند وتحليله...", "assistant");
  try {
    const response = await fetch("/api/analyze-document", { method: "POST", body: formData });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "تعذر تحليل المستند.");
    waiting.textContent = data.analysis;
  } catch (error) {
    waiting.textContent = error.message;
  } finally {
    submitButton.disabled = false;
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }
});

document.getElementById("contactForm").addEventListener("submit", (event) => {
  event.preventDefault();
  document.getElementById("formHint").textContent =
    "هذا نموذج واجهة فقط. اربطه بخدمة استقبال آمنة أو بنظام المكتب قبل استقبال بيانات العملاء.";
});
