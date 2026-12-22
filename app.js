const state = { step: 0, subject: "", provider: "", mode: "" };
const providers = [
  { id: "chatgpt", title: "ChatGPT", detail: "Universal development kit", available: true },
  { id: "gemini", title: "Gemini", detail: "Gemini development kit", available: true },
  { id: "claude", title: "Claude", detail: "Coming later", available: false },
  { id: "other", title: "Other AI", detail: "Coming later", available: false },
  { id: "universal", title: "Universal", detail: "Use a compatible AI of your choice", available: true }
];
const modes = [
  { id: "easy", title: "Easy", detail: "Answer a few questions. Your AI handles the course design." },
  { id: "advanced", title: "Advanced", detail: "Guide the depth, topics and examples as your expedition takes shape." }
];
const titles = ["What would you like to explore?", "Which AI will you use?", "How would you like to create it?", "Your expedition kit is ready"];
const panel = document.getElementById("panel");
const actions = document.getElementById("actions");
const heading = document.getElementById("step-title");

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}
function action(label, handler, primary = false) {
  const button = element("button", primary ? "primary" : "", label);
  button.type = "button";
  button.addEventListener("click", handler);
  actions.append(button);
  return button;
}
function go(step) {
  state.step = step;
  render();
  heading.focus({ preventScroll: true });
}
function choices(items, key) {
  const group = element("div", "options");
  group.setAttribute("role", "group");
  group.setAttribute("aria-label", key === "provider" ? "AI provider" : "Creation mode");
  items.forEach(item => {
    const button = element("button", "option");
    button.type = "button";
    button.disabled = item.available === false;
    button.setAttribute("aria-pressed", String(state[key] === item.id));
    button.append(element("strong", "", item.title), element("small", "", item.detail));
    if (item.id === "easy") button.append(element("span", "badge", "Recommended for your first expedition"));
    button.addEventListener("click", () => {
      state[key] = item.id;
      group.querySelectorAll("button").forEach(other => other.setAttribute("aria-pressed", "false"));
      button.setAttribute("aria-pressed", "true");
      next.disabled = false;
    });
    group.append(button);
  });
  panel.append(group);
  const next = action("Continue →", () => go(state.step + 1), true);
  next.disabled = !state[key];
}
function kitName() {
  if (state.provider === "gemini") {
    return state.mode === "easy" ? "Atlas_Cosmosis_3.9.9_Gemini_Easy_Dev_Kit_Rev5.zip" : "Atlas_Cosmosis_3.9.9_Gemini_Advanced_Dev_Kit_Rev5.zip";
  }
  return "Atlas_Cosmosis_3.9.9_Universal_Dev_Kit_Rev5.zip";
}
const universalFilename = "Atlas_Cosmosis_3.9.9_Universal_Dev_Kit_Rev5.zip";
let universalCache;
async function universalKit() {
  if (!universalCache) universalCache = (async () => {
    const parts = await Promise.all([1, 2, 3, 4, 5].map(async number => {
      const response = await fetch("kits/" + universalFilename + ".part" + number);
      if (!response.ok) throw new Error("Missing kit file");
      return response.arrayBuffer();
    }));
    const zip = new Blob(parts, { type: "application/zip" });
    const digest = await crypto.subtle.digest("SHA-256", await zip.arrayBuffer());
    const checksum = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
    if (checksum !== "786595728cb4f45d3d3b41185e53884c4ee4779887818f3c8356d33a9abca8ff") throw new Error("Incomplete kit");
    return zip;
  })().catch(error => { universalCache = undefined; throw error; });
  return universalCache;
}
function saveBlob(blob, filename) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
}
async function starterFromKit() {
  const bytes = new Uint8Array(await (await universalKit()).arrayBuffer());
  const view = new DataView(bytes.buffer);
  const decoder = new TextDecoder();
  let end = bytes.length - 22;
  while (end >= Math.max(0, bytes.length - 65557) && view.getUint32(end, true) !== 0x06054b50) end--;
  if (end < Math.max(0, bytes.length - 65557)) throw new Error("Invalid ZIP");
  let pos = view.getUint32(end + 16, true);
  const count = view.getUint16(end + 10, true);
  const wanted = "Atlas_Cosmosis_3.9.9_Universal_Dev_Kit/Atlas_Cosmosis_3.9.9_Community_Starter.zip";
  for (let i = 0; i < count; i++) {
    if (view.getUint32(pos, true) !== 0x02014b50) throw new Error("Invalid directory");
    const method = view.getUint16(pos + 10, true);
    const size = view.getUint32(pos + 20, true);
    const nameLength = view.getUint16(pos + 28, true);
    const extra = view.getUint16(pos + 30, true);
    const comment = view.getUint16(pos + 32, true);
    const local = view.getUint32(pos + 42, true);
    const name = decoder.decode(bytes.subarray(pos + 46, pos + 46 + nameLength));
    if (name === wanted) {
      if (view.getUint32(local, true) !== 0x04034b50) throw new Error("Invalid entry");
      const offset = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
      const compressed = bytes.subarray(offset, offset + size);
      if (method === 0) return new Blob([compressed], { type: "application/zip" });
      if (method !== 8 || typeof DecompressionStream === "undefined") throw new Error("Unsupported browser");
      const stream = new Blob([compressed]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
      return new Response(stream).blob();
    }
    pos += 46 + nameLength + extra + comment;
  }
  throw new Error("Starter missing");
}
function renderHandoff() {
  const provider = providers.find(item => item.id === state.provider);
  const mode = modes.find(item => item.id === state.mode);
  panel.append(element("p", "hint", state.subject + " · " + provider.title + " · " + mode.title));
  const notice = element("div", "notice");
  notice.append(element("strong", "", "Suggested settings. "));
  notice.append(document.createTextNode(state.provider === "gemini"
    ? "Use Task mode where available. Choose Pro with High thinking for a full expedition, or Medium for a smaller one."
    : state.provider === "chatgpt"
      ? "Use a model with file creation and code execution. Choose a higher reasoning setting for a large expedition."
      : "Choose an AI that can read files, run Python and return downloadable ZIPs."));
  const handoff = element("div", "handoff");
  handoff.append(notice);
  const downloads = element("div", "handoff-buttons");
  const filename = kitName();
  if (state.provider === "gemini") {
    const download = element("a", "button primary", "Download development kit ↓");
    download.href = "kits/" + filename;
    download.download = filename;
    downloads.append(download);
  } else {
    const download = element("button", "primary", "Download development kit ↓");
    const progress = element("span", "status");
    progress.setAttribute("role", "status");
    download.addEventListener("click", async () => {
      download.disabled = true;
      progress.textContent = "Preparing your download…";
      try {
        const zip = await universalKit();
        const link = document.createElement("a");
        link.href = URL.createObjectURL(zip);
        link.download = filename;
        document.body.append(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(link.href), 60000);
        progress.textContent = "Download started.";
      } catch {
        progress.textContent = "Download interrupted. Check your connection and try again.";
      } finally {
        download.disabled = false;
      }
    });
    downloads.append(download, progress);
  }
  handoff.append(downloads);
  const starter = element("button", "", "Download matching Atlas Starter");
  const starterStatus = element("span", "status");
  starterStatus.setAttribute("role", "status");
  starter.addEventListener("click", async () => {
    starter.disabled = true;
    starterStatus.textContent = "Preparing Starter…";
    try {
      saveBlob(await starterFromKit(), "Atlas_Cosmosis_3.9.9_Community_Starter.zip");
      starterStatus.textContent = "Starter download started.";
    } catch {
      starterStatus.textContent = "Download failed. Try again, or download the Universal kit and extract the Starter inside it.";
    } finally { starter.disabled = false; }
  });
  const starterRow = element("div", "handoff-buttons");
  starterRow.append(starter, starterStatus);
  handoff.append(starterRow);

  handoff.append(element("h3", "", "Start your AI conversation"));
  const instructions = element("ol");
  [
    "Download the kit above.",
    "Open your AI in a new conversation and attach the downloaded ZIP.",
    "Copy the message below, paste it into the conversation and send it.",
    "Answer the remaining questions and upload any requested sources.",
    "Install the finished expedition ZIP in Atlas Cosmosis through Supply Station."
  ].forEach(line => instructions.append(element("li", "", line)));
  handoff.append(instructions);
  const promptLabel = element("label", "field-label", "Opening message");
  promptLabel.htmlFor = "prompt";
  const prompt = element("textarea");
  prompt.id = "prompt";
  prompt.readOnly = true;
  const file = state.provider === "gemini" ? "START_" + state.mode.toUpperCase() + ".txt" : "Prompts/START_" + state.mode.toUpperCase() + ".txt";
  prompt.value = "Read " + file + (state.provider === "gemini" ? " and AUTHORING_GUIDE.md" : " and README.md") + " in the attached Atlas Cosmosis development kit. Follow the teaching and game contract. My expedition subject is " + JSON.stringify(state.subject) + ". Follow " + mode.title + " mode. Ask me one remaining question at a time, using multiple-choice options where practical. Check source needs and request any uploads before building the expedition.";
  if (state.provider === "gemini") {
    prompt.value += " When requesting source files, give me a complete sentence to paste with my attachments. Include the expedition subject, mode and current step, for example: ‘These are the requested sources for " + state.subject + " in " + mode.title + " mode. Resume the Atlas Cosmosis source check and confirm which files you can read before drafting.’ Never ask for a single-letter reply with attachments. If earlier context is missing, ask me for the latest brief instead of restarting or guessing.";
  }
  prompt.value += " Before delivery, include a newsroom with five stories, a movement action game and one other distinct subject-specific game. Use unique wordless scene art for every cabinet and game. Teach foundations with worked examples before extensions. Require two to six meaningful learning checkpoints on each action map and distinct Learn more explanations for lessons. Check reader settings, exits and sound events. Check that the solar system code uses only uppercase letters and digits. Before delivery, check that all ZIP paths are unique when compared case-insensitively. Use one cover filename and match its exact spelling and case in every reference and in Package.json. Verify the final ZIP inventory, sizes and hashes after any rename or removal.";
  const copy = element("button", "primary", "Copy opening message");
  copy.type = "button";
  const status = element("div", "status");
  status.setAttribute("role", "status");
  copy.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(prompt.value);
      status.textContent = "Opening message copied.";
    } catch {
      prompt.focus();
      prompt.select();
      status.textContent = "Message selected. Use your device’s Copy command.";
    }
  });
  const buttons = element("div", "handoff-buttons");
  buttons.append(copy);
  if (["chatgpt", "gemini"].includes(state.provider)) {
    const open = element("a", "button", "Open " + provider.title + " ↗");
    open.href = state.provider === "gemini" ? "https://gemini.google.com/" : "https://chatgpt.com/";
    open.target = "_blank";
    open.rel = "noopener noreferrer";
    buttons.append(open);
  }
  handoff.append(promptLabel, prompt, buttons, status);
  panel.append(handoff);
  action("Start another expedition", () => {
    Object.assign(state, { step: 0, subject: "", provider: "", mode: "" });
    go(0);
  });
}
function render() {
  panel.replaceChildren();
  actions.replaceChildren();
  heading.textContent = titles[state.step];
  document.getElementById("step-count").textContent = "Step " + (state.step + 1) + " of 4";
  document.querySelectorAll("#steps li").forEach((item, index) => {
    item.className = index === state.step ? "active" : index < state.step ? "done" : "";
    if (index === state.step) item.setAttribute("aria-current", "step");
    else item.removeAttribute("aria-current");
  });
  if (state.step > 0) {
    const back = action("← Back", () => go(state.step - 1));
    back.style.marginRight = "auto";
  }
  if (state.step === 0) {
    const form = element("form");
    const label = element("label", "field-label", "Expedition subject");
    label.htmlFor = "subject";
    const input = element("input");
    input.id = "subject";
    input.maxLength = 180;
    input.placeholder = "e.g. Intro to Ecology";
    input.value = state.subject;
    input.required = true;
    const hint = element("p", "hint", "Enter a topic you would like to learn about.");
    form.append(label, input, hint);
    form.addEventListener("submit", event => {
      event.preventDefault();
      if (!input.value.trim()) return;
      state.subject = input.value.trim();
      go(1);
    });
    panel.append(form);
    const next = action("Continue →", () => form.requestSubmit(), true);
    next.disabled = !input.value.trim();
    input.addEventListener("input", () => { state.subject = input.value; next.disabled = !input.value.trim(); });
  } else if (state.step === 1) {
    choices(providers, "provider");
    panel.append(element("p", "hint", "Creating an expedition can use a substantial share of your AI allowance. Usage depends on your model, plan and course size."));
  } else if (state.step === 2) {
    choices(modes, "mode");
  } else {
    renderHandoff();
  }
}
render();
