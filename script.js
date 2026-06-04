const header = document.querySelector("[data-header]");
const revealItems = document.querySelectorAll(".reveal");
const logoImages = document.querySelectorAll(".logo-item img");
const languageSelects = document.querySelectorAll("[data-language-select]");
const languageMenus = document.querySelectorAll("[data-language-menu]");
const languageTriggers = document.querySelectorAll("[data-language-trigger]");
const languageCurrentLabels = document.querySelectorAll("[data-language-current]");
const languageOptionButtons = document.querySelectorAll("[data-language-option]");
const translatableItems = document.querySelectorAll("[data-zh][data-en]");
const translatablePlaceholders = document.querySelectorAll("[data-placeholder-zh][data-placeholder-en]");
const aiOpenButton = document.querySelector("[data-ai-open]");
const aiChat = document.querySelector("[data-ai-chat]");
const aiCloseButton = document.querySelector("[data-ai-close]");
const aiMessages = document.querySelector("[data-ai-messages]");
const aiForm = document.querySelector("[data-ai-form]");
const aiInput = document.querySelector("[data-ai-input]");
const forumFilters = document.querySelectorAll("[data-forum-filter]");
const forumTopics = document.querySelectorAll("[data-topic-category]");
const noteList = document.querySelector("[data-note-list]");
const sortOptions = document.querySelectorAll("[data-sort-option]");
const noteSearch = document.querySelector("[data-note-search]");
const noteDetailPage = document.querySelector("[data-note-detail-page]");
const noteDetails = document.querySelectorAll("[data-note-detail]");

const setHeaderTone = () => {
  if (!header) {
    return;
  }
  if (document.body.classList.contains("forum-page")) {
    header.classList.add("is-light");
    return;
  }
  header.classList.toggle("is-light", window.scrollY > window.innerHeight * 0.72);
};

const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        revealObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.16 }
);

revealItems.forEach((item) => revealObserver.observe(item));
const applyLanguage = (language) => {
  document.documentElement.lang = language === "en" ? "en" : "zh-CN";
  translatableItems.forEach((item) => {
    if (item.hasAttribute("data-hero-title")) {
      item.innerHTML = "";
      item.setAttribute("aria-label", item.dataset[language] || item.dataset.zh);

      if (language === "en") {
        item.textContent = item.dataset.en;
        return;
      }

      [
        ["万", "一"],
        ["有", "无"],
      ].forEach(([text, alt]) => {
        const char = document.createElement("span");
        char.className = "morph-char";
        char.dataset.alt = alt;
        char.textContent = text;
        item.appendChild(char);
      });
      return;
    }

    item.textContent = item.dataset[language] || item.dataset.zh;
  });
  translatablePlaceholders.forEach((item) => {
    item.placeholder = item.dataset[`placeholder${language === "en" ? "En" : "Zh"}`] || item.dataset.placeholderZh;
  });
  languageSelects.forEach((select) => {
    select.value = language;
  });
  languageCurrentLabels.forEach((label) => {
    label.textContent = language === "en" ? "English" : "中文";
  });
  languageOptionButtons.forEach((button) => {
    button.classList.toggle("is-active", button.dataset.languageOption === language);
  });
  localStorage.setItem("wanyou-language", language);
};

logoImages.forEach((image) => {
  const hideBrokenIcon = () => {
    if (image.dataset.fallback && image.src !== image.dataset.fallback) {
      image.src = image.dataset.fallback;
      return;
    }
    image.parentElement?.remove();
  };

  image.addEventListener("error", hideBrokenIcon);
  if (image.complete && image.naturalWidth === 0) {
    hideBrokenIcon();
  }
});

const getCurrentLanguage = () => localStorage.getItem("wanyou-language") || "zh";

const appendAiMessage = (message, type) => {
  if (!aiMessages) {
    return null;
  }
  const item = document.createElement("p");
  item.className = `ai-message ${type === "user" ? "ai-user" : "ai-bot"}`;
  item.textContent = message;
  aiMessages.appendChild(item);
  aiMessages.scrollTop = aiMessages.scrollHeight;
  return item;
};

const getDeepSeekReply = async (message) => {
  const defaultEndpoint = window.location.protocol === "file:" ? "" : "/api/deepseek-chat";
  const endpoint = window.WANYOU_DEEPSEEK_ENDPOINT || defaultEndpoint;
  const language = getCurrentLanguage();

  if (!endpoint) {
    return language === "en"
      ? "The chat UI is ready. To connect DeepSeek for real replies, deploy a secure backend endpoint and set window.WANYOU_DEEPSEEK_ENDPOINT. Do not put the API key in this page."
      : "对话窗口已经做好。真实接入 DeepSeek 需要部署一个安全后端接口，并设置 window.WANYOU_DEEPSEEK_ENDPOINT，不能把 API Key 放在网页源码里。";
  }

  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message, language }),
  });

  if (!response.ok) {
    throw new Error("DeepSeek endpoint failed");
  }

  const data = await response.json();
  return data.reply || data.message || data.content || "";
};

if (aiOpenButton && aiChat && aiInput) {
  aiOpenButton.addEventListener("click", () => {
    aiChat.hidden = false;
    aiInput.focus();
  });
}

if (aiCloseButton && aiChat) {
  aiCloseButton.addEventListener("click", () => {
    aiChat.hidden = true;
  });
}

if (aiChat) {
  aiChat.addEventListener("click", (event) => {
    if (event.target === aiChat) {
      aiChat.hidden = true;
    }
  });
}

if (aiForm && aiInput) {
  aiForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const message = aiInput.value.trim();
    const language = getCurrentLanguage();
    if (!message) {
      return;
    }

    appendAiMessage(message, "user");
    aiInput.value = "";
    const loading = appendAiMessage(language === "en" ? "Thinking..." : "正在思考...", "bot");

    try {
      const reply = await getDeepSeekReply(message);
      if (loading) {
        loading.textContent = reply || (language === "en" ? "No reply received." : "暂时没有收到回复。");
      }
    } catch (error) {
      if (loading) {
        loading.textContent =
          language === "en"
            ? "The DeepSeek connection is not available yet. Please check the backend endpoint."
            : "DeepSeek 连接暂时不可用，请检查后端接口配置。";
      }
    }
  });
}

const applyForumFilter = (filter) => {
  forumFilters.forEach((button) => {
    button.classList.toggle("is-active", button.dataset.forumFilter === filter);
  });
  forumTopics.forEach((topic) => {
    topic.hidden = filter !== "all" && topic.dataset.topicCategory !== filter;
  });
};

forumFilters.forEach((button) => {
  button.addEventListener("click", () => {
    applyForumFilter(button.dataset.forumFilter || "all");
  });
});

const sortNotes = (sortType) => {
  if (!noteList) {
    return;
  }

  sortOptions.forEach((button) => {
    button.classList.toggle("is-active", button.dataset.sortOption === sortType);
  });

  const notes = [...noteList.querySelectorAll("[data-note-date][data-note-rating]")];
  notes
    .sort((a, b) => {
      if (sortType === "rating") {
        return Number(b.dataset.noteRating) - Number(a.dataset.noteRating);
      }
      return new Date(b.dataset.noteDate) - new Date(a.dataset.noteDate);
    })
    .forEach((note) => noteList.appendChild(note));
};

const filterNotes = () => {
  if (!noteList || !noteSearch) {
    return;
  }

  const query = noteSearch.value.trim().toLowerCase();
  const notes = noteList.querySelectorAll("[data-note-date][data-note-rating]");
  notes.forEach((note) => {
    const title = note.dataset.noteTitle || "";
    const author = note.dataset.noteAuthor || "";
    note.hidden = query.length > 0 && !`${title} ${author}`.toLowerCase().includes(query);
  });
};

sortOptions.forEach((button) => {
  button.addEventListener("click", () => {
    sortNotes(button.dataset.sortOption || "time");
    filterNotes();
  });
});

if (noteSearch) {
  noteSearch.addEventListener("input", filterNotes);
}

const showSelectedNoteDetail = () => {
  if (!noteDetailPage || noteDetails.length === 0) {
    return;
  }

  const params = new URLSearchParams(window.location.search);
  const selectedNote = params.get("note") || window.location.hash.slice(1) || "ai-society";
  let hasMatch = false;

  noteDetails.forEach((note) => {
    const isMatch = note.dataset.noteDetail === selectedNote;
    note.hidden = !isMatch;
    hasMatch = hasMatch || isMatch;
  });

  if (!hasMatch) {
    noteDetails.forEach((note, index) => {
      note.hidden = index !== 0;
    });
  }
};

showSelectedNoteDetail();

languageSelects.forEach((select) => {
  select.addEventListener("change", () => applyLanguage(select.value));
});
languageTriggers.forEach((trigger) => {
  trigger.addEventListener("click", () => {
    const menu = trigger.closest("[data-language-menu]");
    const isOpen = menu.classList.toggle("is-open");
    trigger.setAttribute("aria-expanded", String(isOpen));
  });
});
languageOptionButtons.forEach((button) => {
  button.addEventListener("click", () => {
    applyLanguage(button.dataset.languageOption);
    languageMenus.forEach((menu) => menu.classList.remove("is-open"));
    languageTriggers.forEach((trigger) => trigger.setAttribute("aria-expanded", "false"));
  });
});
document.addEventListener("click", (event) => {
  if (event.target.closest("[data-language-menu]")) {
    return;
  }
  languageMenus.forEach((menu) => menu.classList.remove("is-open"));
  languageTriggers.forEach((trigger) => trigger.setAttribute("aria-expanded", "false"));
});
applyLanguage(localStorage.getItem("wanyou-language") || "zh");
setHeaderTone();
window.addEventListener("scroll", setHeaderTone, { passive: true });
