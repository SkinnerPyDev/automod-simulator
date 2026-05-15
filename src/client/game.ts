const root = document.getElementById("root")!;

// ---------- APP CONTAINER ----------
const container = document.createElement("div");
container.style.maxWidth = "900px";
container.style.margin = "20px auto";
container.style.fontFamily = "Arial";
container.style.padding = "20px";
container.style.background = "#111827";
container.style.color = "white";
container.style.borderRadius = "16px";
container.style.boxShadow = "0 10px 30px rgba(0,0,0,0.2)";

// ---------- TITLE ----------
const title = document.createElement("h1");
title.innerText = "AutoMod Playground";
title.style.marginBottom = "8px";

const subtitle = document.createElement("p");
subtitle.innerText =
  "Test simplified AutoMod-style moderation rules before deploying.";
subtitle.style.color = "#9ca3af";
subtitle.style.marginBottom = "20px";

// ---------- LAYOUT ----------
const layout = document.createElement("div");
layout.style.display = "grid";
layout.style.gridTemplateColumns = "1fr 1fr";
layout.style.gap = "20px";

// ---------- LEFT PANEL ----------
const leftPanel = document.createElement("div");

const yamlLabel = document.createElement("div");
yamlLabel.innerText = "Rules";
yamlLabel.style.marginBottom = "8px";
yamlLabel.style.fontWeight = "bold";

const ruleInput = document.createElement("textarea");
ruleInput.placeholder = "Paste AutoMod-style rules here...";
ruleInput.style.width = "100%";
ruleInput.style.height = "350px";
ruleInput.style.padding = "14px";
ruleInput.style.borderRadius = "10px";
ruleInput.style.border = "1px solid #374151";
ruleInput.style.background = "#0f172a";
ruleInput.style.color = "#e5e7eb";
ruleInput.style.fontFamily = "monospace";
ruleInput.style.fontSize = "14px";
ruleInput.style.resize = "vertical";

// ---------- RIGHT PANEL ----------
const rightPanel = document.createElement("div");

const postLabel = document.createElement("div");
postLabel.innerText = "Test Post";
postLabel.style.marginBottom = "8px";
postLabel.style.fontWeight = "bold";

function makeInput(placeholder: string) {
  const input = document.createElement("input");

  input.placeholder = placeholder;
  input.style.width = "100%";
  input.style.padding = "12px";
  input.style.marginBottom = "12px";
  input.style.borderRadius = "10px";
  input.style.border = "1px solid #374151";
  input.style.background = "#0f172a";
  input.style.color = "white";

  return input;
}

const titleInput = makeInput("Post title");
const bodyInput = makeInput("Post body");
const authorInput = makeInput("Author username");
const karmaInput = makeInput("User karma");
const ageInput = makeInput("Account age (days)");

// ---------- BUTTONS ----------
const buttonRow = document.createElement("div");
buttonRow.style.display = "flex";
buttonRow.style.gap = "10px";
buttonRow.style.marginTop = "10px";

function makeButton(text: string, bg: string) {
  const btn = document.createElement("button");

  btn.innerText = text;
  btn.style.padding = "12px 16px";
  btn.style.border = "none";
  btn.style.borderRadius = "10px";
  btn.style.cursor = "pointer";
  btn.style.background = bg;
  btn.style.color = "white";
  btn.style.fontWeight = "bold";

  return btn;
}

const exampleBtn = makeButton("Load Example", "#374151");
const testBtn = makeButton("Test Rules", "#2563eb");

buttonRow.appendChild(exampleBtn);
buttonRow.appendChild(testBtn);

// ---------- ERROR BOX ----------
const errorBox = document.createElement("div");
errorBox.style.marginTop = "15px";
errorBox.style.color = "#fca5a5";

// ---------- RESULT AREA ----------
const summaryBox = document.createElement("div");

summaryBox.style.marginTop = "20px";
summaryBox.style.marginBottom = "20px";
summaryBox.style.padding = "14px";
summaryBox.style.borderRadius = "12px";
summaryBox.style.background = "#1f2937";
summaryBox.style.color = "white";
const result = document.createElement("div");
result.style.marginTop = "25px";

// ---------- EXAMPLE ----------
exampleBtn.onclick = () => {
  ruleInput.value = `---
title: ["spam"]
action: remove

---
body: ["discord"]
action: report

---
author: ["bot"]
action: filter

---
karma: <50
action: filter

---
account_age: <7
action: remove

---
title: ["/free\\s+nitro/i"]
action: remove`;

  titleInput.value = "FREE nitro giveaway";
  bodyInput.value = "join my discord server";
  authorInput.value = "bot123";
  karmaInput.value = "10";
  ageInput.value = "2";
};

// ---------- PARSER ----------
function parseRules(text: string) {
  try {
    return text
      .split("---")
      .map(r => r.trim())
      .filter(Boolean)
      .map(rule => {
        const obj: any = {};

        function extract(key: string) {
          const match = rule.match(new RegExp(`${key}:\\s*(.*)`));
          if (!match) return null;

          let value = match[1].trim();

          if (value.startsWith("[") && value.endsWith("]")) {
            value = value.slice(1, -1);
          }

          return value
            .replace(/"/g, "")
            .split(",")
            .map(v => v.trim().toLowerCase())
            .filter(Boolean);
        }

        obj.title = extract("title");
        obj.body = extract("body");
        obj.author = extract("author");
        obj.karma = extract("karma");
        obj.account_age = extract("account_age");
        const supportedFields = [
          "title",
          "body",
          "author",
          "karma",
          "account_age",
          "action"
        ];

        const lines = rule.split("\n");

        obj.unsupported = [];

        lines.forEach(line => {
          const trimmed = line.trim();

          if (!trimmed || trimmed.startsWith("#")) return;

          const keyMatch = trimmed.match(/^([a-zA-Z_+]+):/);

          if (!keyMatch) return;

          const key = keyMatch[1];

          if (!supportedFields.includes(key)) {
            obj.unsupported.push(key);
          }
        });

        const actionMatch = rule.match(/action:\s*(\w+)/);

        if (!actionMatch) {
          throw new Error("Missing action in one of the rules");
        }

        obj.action = actionMatch[1];

        return obj;
      });
  } catch (err: any) {
    throw new Error(err.message || "Invalid YAML-style rules");
  }
}

// ---------- MATCHING ----------
function matchField(fieldValue: string, keywords: string[], fieldName: string) {
  if (!keywords || !fieldValue) return null;

  for (let word of keywords) {
    word = word.toLowerCase();

    // REGEX SUPPORT
    if (word.startsWith("/") && word.lastIndexOf("/") > 0) {
      try {
        const lastSlash = word.lastIndexOf("/");
        const pattern = word.slice(1, lastSlash);
        const flags = word.slice(lastSlash + 1) || "i";

        const regex = new RegExp(pattern, flags);

        if (regex.test(fieldValue)) {
          return `${fieldName} matched regex ${word}`;
        }
      } catch {
        return `Invalid regex: ${word}`;
      }
    }

    // NORMAL MATCH
    else if (fieldValue.includes(word)) {
      return `${fieldName} matched \"${word}\"`;
    }
  }

  return null;
}

// ---------- RUN RULES ----------
testBtn.onclick = () => {
  feed.innerHTML = `
  <div style="font-weight:bold;margin-bottom:10px;">
    Moderation Feed
  </div>
`;
  result.innerHTML = "";
  errorBox.innerHTML = "";

  let rules: any[] = [];

  try {
    rules = parseRules(ruleInput.value);
    const supportedCount = rules.filter(
      r => !r.unsupported || r.unsupported.length === 0
    ).length;

    const unsupportedCount = rules.filter(
      r => r.unsupported && r.unsupported.length > 0
    ).length;

    summaryBox.innerHTML = `
  <div style="font-weight:bold;margin-bottom:10px;">
    Validation Summary
  </div>

  <div>Rules Imported: ${rules.length}</div>
  <div>Fully Supported: ${supportedCount}</div>
  <div>Partially Unsupported: ${unsupportedCount}</div>
`;
  } catch (err: any) {
    errorBox.innerText = err.message;
    return;
  }

  const post = {
    title: titleInput.value.toLowerCase(),
    body: bodyInput.value.toLowerCase(),
    author: authorInput.value.toLowerCase(),
    karma: Number(karmaInput.value || 0),
    age: Number(ageInput.value || 0)
  };

  let anyMatched = false;

  rules.forEach((rule, i) => {
    let matched = false;
    let reason = "No match";

    // TITLE
    const titleMatch = matchField(post.title, rule.title, "title");

    if (titleMatch) {
      matched = true;
      reason = titleMatch;
    }

    // BODY
    if (!matched) {
      const bodyMatch = matchField(post.body, rule.body, "body");

      if (bodyMatch) {
        matched = true;
        reason = bodyMatch;
      }
    }

    // AUTHOR
    if (!matched) {
      const authorMatch = matchField(post.author, rule.author, "author");

      if (authorMatch) {
        matched = true;
        reason = authorMatch;
      }
    }

    // KARMA
    if (!matched && rule.karma) {
      const limit = parseInt(rule.karma[0].replace("<", ""));

      if (post.karma < limit) {
        matched = true;
        reason = `karma below ${limit}`;
      }
    }

    // ACCOUNT AGE
    if (!matched && rule.account_age) {
      const limit = parseInt(rule.account_age[0].replace("<", ""));

      if (post.age < limit) {
        matched = true;
        reason = `account age below ${limit} days`;
      }
    }

    if (matched) anyMatched = true;

    // CARD
    const card = document.createElement("div");
    card.style.border = matched
      ? "1px solid #16a34a"
      : "1px solid #374151";
    card.style.background = matched ? "#052e16" : "#111827";
    card.style.padding = "14px";
    card.style.borderRadius = "12px";
    card.style.marginBottom = "12px";

    let badgeText = "APPROVED";
    let badgeColor = "#6b7280";

    if (matched) {
      switch (rule.action) {
        case "remove":
          badgeText = "REMOVED";
          badgeColor = "#dc2626";
          break;

        case "filter":
          badgeText = "FILTERED";
          badgeColor = "#ca8a04";
          break;

        case "report":
          badgeText = "REPORTED";
          badgeColor = "#2563eb";
          break;

        default:
          badgeText = "MATCHED";
          badgeColor = "#16a34a";
      }
    }

    card.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
        <b>Rule ${i + 1}</b>

        <span style="
          background:${badgeColor};
          color:white;
          padding:4px 10px;
          border-radius:999px;
          font-size:12px;
          font-weight:bold;
        ">
          ${badgeText}
        </span>
      </div>

      <div style="margin-bottom:6px;">
        <b>Action:</b> ${matched ? rule.action : "none"}
      </div>

      <div>
        <b>Reason:</b> ${reason}
        ${rule.unsupported && rule.unsupported.length
        ? `
      <div style="
        margin-top:10px;
        color:#fca5a5;
        font-size:13px;
      ">
        Unsupported fields:
        ${rule.unsupported.join(", ")}
      </div>
    `
        : ""
      }
      </div>
    `;

    result.appendChild(card);
    const log = document.createElement("div");

    log.style.marginTop = "8px";
    log.style.fontSize = "14px";

    if (matched) {
      log.innerHTML = `
    [${badgeText}] Rule ${i + 1} triggered → ${reason}
  `;
    } else {
      log.innerHTML = `
    [APPROVED] Rule ${i + 1} did not trigger
  `;
    }

    feed.appendChild(log);
  });

  // EMPTY STATE
  if (!anyMatched) {
    const empty = document.createElement("div");

    empty.style.padding = "15px";
    empty.style.borderRadius = "10px";
    empty.style.background = "#1f2937";
    empty.style.color = "#9ca3af";

    empty.innerText = "No moderation rules were triggered.";

    result.prepend(empty);
  }
};

// ---------- BUILD ----------
leftPanel.appendChild(yamlLabel);
leftPanel.appendChild(ruleInput);

rightPanel.appendChild(postLabel);
rightPanel.appendChild(titleInput);
rightPanel.appendChild(bodyInput);
rightPanel.appendChild(authorInput);
rightPanel.appendChild(karmaInput);
rightPanel.appendChild(ageInput);
rightPanel.appendChild(buttonRow);
rightPanel.appendChild(errorBox);

layout.appendChild(leftPanel);
layout.appendChild(rightPanel);

container.appendChild(title);
container.appendChild(subtitle);
const importBox = document.createElement("div");

importBox.style.background = "#1f2937";
importBox.style.padding = "14px";
importBox.style.borderRadius = "12px";
importBox.style.marginBottom = "20px";

importBox.innerHTML = `
  <div style="font-weight:bold;margin-bottom:8px;">
    Import Subreddit AutoMod Config
  </div>

  <div style="color:#9ca3af;font-size:14px;">
    Paste existing AutoMod rules below to test supported conditions.
  </div>
`;

container.appendChild(importBox);
container.appendChild(layout);
container.appendChild(summaryBox);
const feed = document.createElement("div");

feed.style.marginTop = "20px";
feed.style.background = "#1f2937";
feed.style.padding = "14px";
feed.style.borderRadius = "12px";

feed.innerHTML = `
  <div style="font-weight:bold;margin-bottom:10px;">
    Moderation Feed
  </div>
`;

container.appendChild(feed);
container.appendChild(result);

root.appendChild(container);