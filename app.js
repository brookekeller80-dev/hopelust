// ========================================
// HOPELUST — CONFIGURATION
// ========================================

const categories = [
    "All",
    "Kindness",
    "Compassion",
    "Resilience",
    "Human connection",
    "Second chances",
    "Everyday heroes",
    "Never too late",
    "Reasons to hope"
];

let stories = [];
let evergreenStories = [];

let active = "All";
let activeCollection = "All";

const $ = id => document.getElementById(id);


// ========================================
// HELPER FUNCTIONS
// ========================================

function node(tag, text = "", cls = "") {

    const element = document.createElement(tag);

    element.textContent = text;

    if (cls) {
        element.className = cls;
    }

    return element;
}


// ========================================
// DUPLICATE REMOVAL
// ========================================

function normalizeTitle(title) {

    return String(title || "")
        .normalize("NFKC")
        .toLowerCase()
        .replace(/[^\p{L}\p{N}\s]/gu, "")
        .replace(/\s+/g, " ")
        .trim();
}

function normalizeUrl(url) {

    try {

        const parsed = new URL(url);

        parsed.hash = "";

        for (const key of [...parsed.searchParams.keys()]) {

            if (
                key.toLowerCase().startsWith("utm_") ||
                ["fbclid", "gclid"].includes(key.toLowerCase())
            ) {
                parsed.searchParams.delete(key);
            }

        }

        parsed.searchParams.sort();

        return parsed.href.replace(/\/$/, "");

    } catch {

        return String(url || "").trim();

    }

}

function deduplicateStories(items) {

    const seenTitles = new Set();
    const seenUrls = new Set();

    const sorted = [...items].sort((a, b) =>
        Number(Boolean(b.evergreen)) -
        Number(Boolean(a.evergreen)) ||
        (b.score || 0) - (a.score || 0)
    );

    return sorted.filter(story => {

        const title = normalizeTitle(story.title);
        const url = normalizeUrl(story.url);

        if (
            (title && seenTitles.has(title)) ||
            (url && seenUrls.has(url))
        ) {
            return false;
        }

        if (title) seenTitles.add(title);
        if (url) seenUrls.add(url);

        return true;

    });

}


// ========================================
// CREATE STORY CARDS
// ========================================

function createStoryCard(story) {

    const card = node("article", "", "story");

    const label = story.evergreen
        ? story.collection || story.category
        : story.category;

    card.append(
        node("span", label || "Inspiration", "category"),
        node("h3", story.title)
    );

    let metadata = story.source || "";

    if (story.date && !story.evergreen) {

        metadata += " · " + story.date.slice(0, 10);

    }

    card.append(node("span", metadata, "meta"));

    if (story.summary) {

        card.append(node("p", story.summary));

    }

    try {

        const url = new URL(story.url, document.baseURI);

        if (["https:", "http:"].includes(url.protocol)) {

            const link = node(
                "a",
                story.evergreen
                    ? "Discover their story →"
                    : "Read original story →"
            );

           link.href = url.href;

if (url.origin !== window.location.origin) {
    link.target = "_blank";
    link.rel = "noopener noreferrer";
}

card.append(link);

        }

    } catch {
        // Ignore invalid story URLs.
    }

    return card;

}


// ========================================
// RENDER DAILY STORIES
// ========================================

function render() {

    const query = $("search").value
        .toLowerCase()
        .trim();

    const shown = stories.filter(story => {

        const matchesCategory =
            active === "All" ||
            story.category === active;

        const matchesSearch = [
            story.title,
            story.summary,
            story.source,
            story.category
        ]
            .join(" ")
            .toLowerCase()
            .includes(query);

        return matchesCategory && matchesSearch;

    });

    $("grid").replaceChildren();

    $("status").textContent = shown.length
        ? `${shown.length} ${shown.length === 1 ? "story" : "stories"}`
        : stories.length
            ? "No matching stories."
            : "New stories are coming soon.";

    for (const story of shown) {

        $("grid").append(createStoryCard(story));

    }

}


// ========================================
// RENDER EVERGREEN STORIES
// ========================================

function renderEvergreen() {

    const shown = evergreenStories.filter(story =>

        activeCollection === "All" ||
        story.collection === activeCollection

    );

    $("evergreen-grid").replaceChildren();

    $("collection-title").textContent =
        activeCollection === "All"
            ? "Explore timeless stories"
            : activeCollection;

    $("evergreen-status").textContent = shown.length
        ? `${shown.length} ${shown.length === 1 ? "story" : "stories"}`
        : "We're gathering inspiring stories for this collection. Check back soon.";

    for (const story of shown) {

        $("evergreen-grid").append(
            createStoryCard(story)
        );

    }

}


// ========================================
// DAILY CATEGORY FILTERS
// ========================================

$("filters").replaceChildren();

for (const category of categories) {

    const button = node("button", category);

    button.type = "button";

    button.setAttribute(
        "aria-pressed",
        String(category === active)
    );

    button.onclick = () => {

        active = category;

        for (const item of $("filters").children) {

            item.setAttribute(
                "aria-pressed",
                String(item === button)
            );

        }

        render();

    };

    $("filters").append(button);

}

$("search").oninput = render;


// ========================================
// EVERGREEN COLLECTION FILTERS
// ========================================

const collectionButtons = document.querySelectorAll(
    ".collection-card"
);

for (const button of collectionButtons) {

    button.setAttribute("aria-pressed", "false");

    button.addEventListener("click", () => {

        activeCollection = button.dataset.collection;

        for (const item of collectionButtons) {

            item.setAttribute(
                "aria-pressed",
                String(item === button)
            );

        }

        renderEvergreen();

    });

}


// ========================================
// VIEW ALL EVERGREEN STORIES
// ========================================

$("show-all-evergreen").addEventListener("click", () => {

    activeCollection = "All";

    for (const button of collectionButtons) {

        button.setAttribute("aria-pressed", "false");

    }

    renderEvergreen();

});


// ========================================
// LOAD JSON FILES
// ========================================

async function loadJson(filename) {

    const response = await fetch(filename, {
        cache: "no-store"
    });

    if (!response.ok) {

        throw new Error(`Unable to load ${filename}`);

    }

    return response.json();

}


// ========================================
// LOAD AND ORGANIZE ALL STORIES
// ========================================

async function loadStories() {

    $("status").textContent = "Gathering good news…";

    $("evergreen-status").textContent =
        "Gathering timeless inspiration…";

    const [dailyResult, evergreenResult] =
        await Promise.allSettled([

            loadJson("stories.json"),
            loadJson("evergreen.json")

        ]);

    const dailyData =
        dailyResult.status === "fulfilled"
            ? dailyResult.value
            : {};

    const evergreenData =
        evergreenResult.status === "fulfilled"
            ? evergreenResult.value
            : {};

    const combined = [

        ...(evergreenData.stories || []).map(story => ({
            ...story,
            evergreen: true
        })),

        ...(dailyData.stories || [])

    ];

    const unique = deduplicateStories(combined);

    evergreenStories = unique.filter(
        story => story.evergreen === true
    );

    stories = unique.filter(
        story => story.evergreen !== true
    );

    stories.sort((a, b) =>

        String(b.date || "").localeCompare(
            String(a.date || "")
        )

    );

    $("updated").textContent = dailyData.updated
        ? "Updated " + dailyData.updated.slice(0, 10)
        : "";

    render();

    renderEvergreen();

    if (dailyResult.status === "rejected") {

        $("status").textContent =
            "Daily stories could not load. Please try again later.";

    }

    if (
        evergreenResult.status === "rejected" &&
        !evergreenStories.length
    ) {

        $("evergreen-status").textContent =
            "Timeless stories could not load. Please try again later.";

    }

    console.log("Hopelust story library:", {

        totalRecords: combined.length,
        uniqueStories: unique.length,
        duplicatesRemoved: combined.length - unique.length,
        dailyStories: stories.length,
        evergreenStories: evergreenStories.length

    });

}

loadStories();
