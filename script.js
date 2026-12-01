function showPage(pageId, element) {

    // Project pages (fare.html etc.) don't have these sections
    const target = document.getElementById(pageId);
    if (!target) return;

    // Hide all pages
    document.querySelectorAll('.page').forEach(page => {
        page.classList.remove('active');
    });

    // Remove active nav highlight
    document.querySelectorAll('.nav-right a').forEach(link => {
        link.classList.remove('active');
    });

    // Show selected page
    target.classList.add('active');

    // Highlight the matching nav item (also on first load)
    if (!element) {
        element = document.querySelector(`.nav-right a[data-page="${pageId}"]`);
    }
    if (element) {
        element.classList.add('active');
    }

    // Hide description on non-work pages
    const description = document.querySelector('.name-description');

    if (description) {
        description.style.display = pageId === "work" ? "inline" : "none";
    }

    if (typeof measureTopbar === "function" && topbar) measureTopbar();
    if (pageId === "work" && typeof layoutWork === "function") layoutWork();
}

// Top bar: at the top it's transparent with your name + paragraph;
// on scroll the paragraph disappears and a soft white fade appears behind the nav
const topbar = document.querySelector(".topbar");

// Measure the bar's full height so the page starts below it
function measureTopbar() {
    if (!topbar) return;
    const wasScrolled = topbar.classList.contains("scrolled");
    topbar.classList.remove("scrolled");
    const h = topbar.offsetHeight;
    document.documentElement.style.setProperty("--bar-h", h + "px");
    topbar.classList.toggle("scrolled", wasScrolled);
}

function updateTopbar() {
    if (!topbar) return;
    topbar.classList.toggle("scrolled", window.scrollY > 10);
}

window.addEventListener("scroll", updateTopbar, { passive: true });
window.addEventListener("resize", measureTopbar);
window.addEventListener("load", measureTopbar);   // after the font loads
window.addEventListener("DOMContentLoaded", () => { measureTopbar(); updateTopbar(); });

// Check URL for page parameter on load
window.addEventListener("DOMContentLoaded", function () {
    if (!document.querySelector(".page")) return;   // only on the home page
    const params = new URLSearchParams(window.location.search);
    const page = params.get("page");

    if (page) {
        showPage(page);
    } else {
        showPage("work"); // default page
    }
});


// ---------------------------
// Project grid: size each card (portrait / landscape) and stack the columns
// ---------------------------
const GRID_GAP = 20;   // space between cards, in px

function layoutWork() {
    const list = document.querySelector(".work-list");
    if (!list || !list.offsetParent) return;   // skip while the page is hidden

    list.querySelectorAll(".work-row").forEach(row => {
        // data-ratio on the card (e.g. "4/5" portrait, "3/2" landscape) wins;
        // otherwise the card uses the thumbnail's own proportions
        const media = row.querySelector(".work-image img, .work-image video");
        const w = media && (media.naturalWidth || media.videoWidth);
        const h = media && (media.naturalHeight || media.videoHeight);
        if (row.dataset.ratio) {
            row.style.aspectRatio = row.dataset.ratio.replace("/", " / ");
        } else if (w) {
            row.style.aspectRatio = w + " / " + h;
        }
        const height = row.getBoundingClientRect().height;
        row.style.gridRowEnd = "span " + Math.ceil(height + GRID_GAP);
    });
}

document.querySelectorAll(".work-image video").forEach(video => {
    video.addEventListener("loadedmetadata", layoutWork);
});
document.querySelectorAll(".work-image img").forEach(img => {
    img.addEventListener("load", layoutWork);   // re-flow whenever a thumbnail (re)loads
});
window.addEventListener("load", layoutWork);
window.addEventListener("resize", layoutWork);

// ---------------------------
// Project pages: give each image in a row a width that matches its shape,
// so everything in the row ends up the same height
// ---------------------------
function equalizeRows() {
    document.querySelectorAll(".project .feature, .project .row").forEach(row => {
        [...row.children].forEach(item => {
            let ratio = 0;
            if (item.querySelector(".logo-frame") || item.classList.contains("logo-frame")) {
                ratio = 1;                                   // square logo panel
            } else {
                const m = item.matches("img, video") ? item : item.querySelector("img, video");
                const w = m && (m.naturalWidth || m.videoWidth);
                const h = m && (m.naturalHeight || m.videoHeight);
                if (w && h) ratio = w / h;
            }
            if (ratio) item.style.setProperty("--ratio", ratio);
        });
    });
}

document.querySelectorAll(".project img").forEach(img => img.addEventListener("load", equalizeRows));
document.querySelectorAll(".project video").forEach(v => v.addEventListener("loadedmetadata", equalizeRows));
window.addEventListener("load", equalizeRows);
equalizeRows();

// ---------------------------
// Project filters (All / Branding / UI/UX / Creative Coding / Editorial)
// ---------------------------
document.querySelectorAll(".filter-btn").forEach(btn => {
    btn.addEventListener("click", () => {
        const f = btn.dataset.filter;
        document.querySelectorAll(".filter-btn").forEach(b => {
            const on = b === btn;
            b.classList.toggle("active", on);
            b.setAttribute("aria-pressed", on);
        });
        document.querySelectorAll(".work-row").forEach(row => {
            const show = f === "all" || (row.dataset.category || "").split(" ").includes(f);
            row.classList.toggle("is-hidden", !show);
            row.classList.remove("fade-in");
            if (show) { void row.offsetWidth; row.classList.add("fade-in"); }
        });
        if (typeof layoutWork === "function") layoutWork();
    });
});

// ---------------------------
// 1️⃣ List of all projects
// ---------------------------
const allProjects = [
    { title: "UI/UX App Design", link: "tipsi.html", img: "images/tipsi_mockup2.png" },
    { title: "Fare Magazine", link: "fare.html", img: "images/fare.png" },
    { title: "Bloomberg Article", link: "editorial.html", img: "images/editorial.png" },
    { title: "Go Touch Some Grass", link: "gtsg.html", img: "images/artifact.png" },
    { title: "Mantra Merch", link: "mantra.html", img: "images/mock-up2.jpg" },
    { title: "Le Labo", link: "lelabo.html", img: "images/packaging.png" },
    { title: "Growing Relationships", link: "cookie.html", img: "images/cookie.png" },
];

// ---------------------------
// 2️⃣ List of project page filenames
// ---------------------------
const projectPages = allProjects.map(p => p.link);

// ---------------------------
// 3️⃣ Helper to get file name from path
// ---------------------------
function getFileName(path) {
    return path.substring(path.lastIndexOf("/") + 1);
}

// ---------------------------
// 4️⃣ Show random related projects
// ---------------------------
function showRandomRelated() {
    const currentFile = getFileName(window.location.pathname);

    // Only run on project pages
    if (!projectPages.includes(currentFile)) return;

    // Exclude current page from random selection
    const others = allProjects.filter(p => p.link !== currentFile);

    if (others.length === 0) return;

    // Shuffle and pick 3
    const randomThree = others.sort(() => 0.5 - Math.random()).slice(0, 3);

    // Create container
    const container = document.createElement('section');
    container.className = 'related-projects';
    container.innerHTML = `<h3>Other Projects</h3><div class="related-grid"></div>`;
    const grid = container.querySelector('.related-grid');

    randomThree.forEach(proj => {
        const item = document.createElement('a');
        item.className = 'related-item';
        item.href = proj.link;
        item.innerHTML = `<img src="${proj.img}" alt="${proj.title}"><p>${proj.title}</p>`;
        grid.appendChild(item);
    });

    document.body.appendChild(container);
}

// ---------------------------
// 5️⃣ Run on page load
// ---------------------------
// ---------------------------
// 6️⃣ Copyright footer, added to the bottom right of every page
// ---------------------------
function addFooter() {
    if (document.querySelector('.site-footer')) return;   // don't add it twice
    const email = 'tarini.singhania61@gmail.com';
    const year = new Date().getFullYear();                // updates itself each year
    const footer = document.createElement('footer');
    footer.className = 'site-footer';
    footer.innerHTML = `All Work On Site &copy; Tarini Singhania ${year} [<a href="mailto:${email}">${email}</a>]`;

    // the footer's look lives here too, so no CSS file needs changing
    const style = document.createElement('style');
    style.textContent = `
        .site-footer{
            margin:40px 40px 0 40px;
            padding:28px 0 36px 0;
            border-top:1px solid #ececec;
            text-align:right;
            background:transparent;
            font-family:"Libre Caslon Text", "Big Caslon", Caslon, "Times New Roman", serif;
            font-size:14px;
            color:#8a8a8a;
        }
        .site-footer a{ color:inherit; text-decoration:none; }
        .site-footer a:hover{ color:#83acff; }
        @media (max-width: 800px){
            .site-footer{ margin:30px 15px 0 15px; padding:22px 0 28px 0; font-size:12px; text-align:left; }
        }`;
    document.head.appendChild(style);
    document.body.appendChild(footer);
}

window.addEventListener('DOMContentLoaded', addFooter);

// "Other Projects" at the bottom of project pages is turned off.
// To bring it back, remove the two slashes from the start of the next line.
// window.addEventListener('DOMContentLoaded', showRandomRelated);

// ---------------------------
// 6️⃣ Custom cursor
// ---------------------------
let cursor = document.querySelector(".cursor");
if (!cursor) {                      // pages without the cursor div get one
    cursor = document.createElement("div");
    cursor.className = "cursor hidden";
    document.body.appendChild(cursor);
}

const SIZES = { normal: 9, text: 9, media: 9 };    // dot radius in px (same everywhere)

let mouseX = -100, mouseY = -100;
let radius = SIZES.normal;
let targetRadius = SIZES.normal;
let lens = null;          // recolored copy of the hovered text block
let lensSource = null;    // the original block it was copied from

// Is this colour your blue (#83acff) rather than black/grey?
function isBlue(color) {
    const [r, g, b] = (color.match(/\d+(\.\d+)?/g) || []).map(Number);
    return b - r > 60;
}

// Does the element hold visible text of its own?
function hasOwnText(el) {
    return [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
}

// Nearest block-level box, so line wrapping is copied exactly
function blockOf(el) {
    while (el && el.parentElement && getComputedStyle(el).display === "inline") {
        el = el.parentElement;
    }
    return el;
}

function removeLens() {
    if (lens) lens.remove();
    lens = null;
    lensSource = null;
}

// Copy the text block and swap its colours: black → blue, blue → white
function buildLens(block) {
    removeLens();

    const clone = block.cloneNode(true);
    clone.classList.add("cursor-lens");
    clone.setAttribute("aria-hidden", "true");
    clone.removeAttribute("id");
    clone.querySelectorAll("[id]").forEach(n => n.removeAttribute("id"));

    const originals = [block, ...block.querySelectorAll("*")];
    const copies = [clone, ...clone.querySelectorAll("*")];
    originals.forEach((orig, i) => {
        copies[i].style.color = isBlue(getComputedStyle(orig).color) ? "#ffffff" : "#83acff";
        copies[i].style.transition = "none";
    });

    const rect = block.getBoundingClientRect();
    Object.assign(clone.style, {
        position: "fixed",
        left: rect.left + "px",
        top: rect.top + "px",
        width: rect.width + "px",
        margin: "0",
        zIndex: "10000",
        background: "transparent",
        clipPath: "circle(0px at 0px 0px)"
    });

    if (block.closest(".topbar")) {
        // The bar is its own layer, so copy the styles and lift the clone to the page level
        const props = ["fontFamily", "fontSize", "fontWeight", "fontStyle", "lineHeight",
                       "letterSpacing", "wordSpacing", "textTransform", "whiteSpace",
                       "display", "alignItems", "gap", "padding", "textDecoration",
                       "opacity", "visibility"];
        originals.forEach((orig, i) => {
            const cs = getComputedStyle(orig);
            props.forEach(p => { copies[i].style[p] = cs[p]; });
        });
        clone.style.transform = "none";
        clone.style.maxWidth = "none";
        document.body.appendChild(clone);
    } else {
        block.after(clone);   // same parent, so the same CSS rules apply
    }
    lens = clone;
    lensSource = block;
}

// Decide what the dot should do for whatever is under the mouse
document.addEventListener("mouseover", (e) => {
    const el = e.target;
    cursor.classList.remove("on-dark", "on-blue", "on-media");

    if (el.closest && el.closest("img, video, .work-row")) {
        removeLens();
        cursor.classList.add("on-media");
        targetRadius = SIZES.media;
        return;
    }

    if (hasOwnText(el)) {
        const blue = isBlue(getComputedStyle(el).color);
        cursor.classList.add(blue ? "on-blue" : "on-dark");
        targetRadius = SIZES.text;

        const block = blockOf(el);
        if (block !== lensSource) buildLens(block);
        return;
    }

    removeLens();
    targetRadius = SIZES.normal;
});

document.addEventListener("mousemove", (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
    cursor.classList.remove("hidden");
});

document.addEventListener("mouseleave", () => {
    cursor.classList.add("hidden");
    removeLens();
});

// Page switches change the text, so start fresh after a click
document.addEventListener("click", removeLens);

// Animate the dot and keep the recoloured text clipped inside it
function animateCursor() {
    radius += (targetRadius - radius) * 0.25;

    cursor.style.left = mouseX + "px";
    cursor.style.top = mouseY + "px";
    cursor.style.width = cursor.style.height = (radius * 2) + "px";

    if (lens && lensSource) {
        const rect = lensSource.getBoundingClientRect();   // follows scrolling
        lens.style.left = rect.left + "px";
        lens.style.top = rect.top + "px";
        lens.style.clipPath =
            `circle(${radius}px at ${mouseX - rect.left}px ${mouseY - rect.top}px)`;
    }

    requestAnimationFrame(animateCursor);
}
requestAnimationFrame(animateCursor);