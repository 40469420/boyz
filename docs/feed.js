const members = [
  {
    id: "Wachiko",
    name: "XO",
    links: [],
    avatar: "https://pbs.twimg.com/profile_images/2020902234725220352/lTT3zTr5_400x400.jpg",
  },
  {
    id: "_Serveris",
    name: "𝒮𝑒𝓇𝓋",
    links: [],
    avatar: "https://pbs.twimg.com/profile_images/2124944202194993152/mGOGqwii_400x400.jpg",
  },
];
let featured = "",
  posts = [],
  feedMessage = "Loading clips…";

function parseClips(text) {
  const ids = new Map();
  let pick = "";
  for (const [index, raw] of text.split(/\r?\n/).entries()) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const match =
      /^(\*)?\s*https:\/\/(?:(?:www|mobile)\.)?(?:x|twitter)\.com\/(\w{1,15})\/status\/([1-9]\d{0,19})(?:\/video\/\d+)?\/?(?:[?#]\S*)?$/i.exec(
        line,
      );
    const m = match && members.find((person) => person.id.toLowerCase() === match[2].toLowerCase());
    if (!m) {
      console.warn("Skipping unrecognized clips.txt line", index + 1);
      continue;
    }
    const tweet = match[3];
    if (!ids.has(tweet)) ids.set(tweet, { member: m.id, tweet });
    if (match[1] && !pick) pick = tweet;
  }
  return {
    featured: pick,
    posts: [...ids.values()].sort((a, b) => (BigInt(a.tweet) > BigInt(b.tweet) ? -1 : 1)),
  };
}
async function loadClips(render) {
  try {
    const response = await fetch("clips.txt", { cache: "no-cache" });
    if (!response.ok) throw Error("HTTP " + response.status);
    ({ featured, posts } = parseClips(await response.text()));
    feedMessage = "No clips yet.";
  } catch (error) {
    console.error("Could not load clips.txt", error);
    feedMessage = "Couldn’t load clips. Please refresh the page.";
  }
  if (!location.hash || /^#(archive|members)/.test(location.hash)) render();
}
document.addEventListener(
  "load",
  (event) => {
    const frame = event.target;
    if (frame.matches?.(".player iframe") && frame.isConnected)
      frame.parentElement.classList.remove("loading");
  },
  true,
);

const person = (m) =>
  '<img class="avatar" referrerpolicy="no-referrer" src="' +
  m.avatar +
  '" alt=""><span>' +
  m.name +
  "<small>@" +
  m.id +
  "</small></span>";
function embedPost(p) {
  const member = members.find((m) => m.id === p.member);
  const date = new Date(Number(BigInt(p.tweet) >> 22n) + 1288834974657);
  const url = "https://x.com/" + member.id + "/status/" + p.tweet;
  return `<article class="panel clip-post" data-post="${p.tweet}">
 <div class="by"><a href="#archive/${member.id}" title="See @${member.id}’s clips">${person(member)}</a>
 <time datetime="${date.toISOString()}">${date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</time></div>
 <div class="player loading"><iframe scrolling="no" src="https://twitter.com/i/videos/tweet/${p.tweet}" title="Video by @${member.id}" allow="autoplay 'none'; fullscreen; picture-in-picture" allowfullscreen loading="lazy"></iframe><button class="dismiss-clip" aria-label="Return to grid" hidden></button></div>
 <div class="actions">${p.tweet === featured ? '<span class="pick"><svg viewBox="0 0 64 64" aria-hidden="true"><path d="M35 56C29 46 1 19 10 12Q19 4 28 26C36 6 55 0 55 12S37 47 30 59M40 58Q4 23 8 11T26 30Q47-5 57 9T27 57"/></svg>clip of the month</span>' : ""}<button type="button" class="expand" aria-expanded="false">expand ⤢</button><a aria-label="View @${member.id}’s post on X" href="${url}" target="_blank" rel="noopener noreferrer">view on 𝕏 ↗</a></div></article>`;
}
// Animate from the current screen position, including interrupted transitions.
function sizeClip(post, wide) {
  const player = post.querySelector(".player");
  const before = player.getBoundingClientRect();
  player.getAnimations().forEach((a) => a.cancel());
  const button = post.querySelector(".expand");
  post.classList.toggle("wide", wide);
  button.setAttribute("aria-expanded", String(wide));
  button.textContent = wide ? "back to grid ↙" : "expand ⤢";
  if (!wide) {
    post.querySelector(".dismiss-clip").hidden = true;
    stopClip(post);
  }
  post.scrollIntoView({ block: wide ? "center" : "nearest", behavior: "instant" });
  const after = player.getBoundingClientRect();
  if (!after.width || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const dx = before.left - after.left,
    dy = before.top - after.top;
  player.animate(
    [
      {
        transform: "translate(" + dx + "px," + dy + "px) scale(" + before.width / after.width + ")",
      },
      { transform: "none" },
    ],
    { duration: wide ? 380 : 310, easing: "cubic-bezier(.22,.8,.25,1)" },
  );
}
function openClip(post) {
  if (!post || post.classList.contains("wide") || !matchMedia("(min-width:741px)").matches) return;
  document.querySelectorAll(".clip-post.wide").forEach((other) => sizeClip(other, false));
  sizeClip(post, true);
}
// Let X receive the initial play gesture. Its cross-origin clicks don't
// bubble, so expose a dismiss target over the picture after activation.
let activeClip = null;
function stopClip(post) {
  if (post !== activeClip) return;
  activeClip = null;
  // Replacing the cross-origin frame stops its audio and restores X's poster.
  const frame = post.querySelector("iframe");
  frame.parentElement.classList.add("loading");
  frame.replaceWith(frame.cloneNode(false));
}
function focusPlayer() {
  const frame = document.activeElement;
  if (!frame?.matches(".clip-post .player iframe")) return;
  const post = frame.closest(".clip-post");
  if (activeClip && activeClip !== post) stopClip(activeClip);
  activeClip = post;
  openClip(post);
  if (post.classList.contains("wide")) post.querySelector(".dismiss-clip").hidden = false;
}
window.addEventListener("blur", () => requestAnimationFrame(focusPlayer));
document.addEventListener("focusin", focusPlayer);
let lastPick = "";
function shuffleClip() {
  const cards = [...document.querySelectorAll(".clip-post")];
  if (!cards.length) return;
  const pool = cards.length > 1 ? cards.filter((card) => card.dataset.post !== lastPick) : cards;
  const next = pool[Math.floor(Math.random() * pool.length)];
  lastPick = next.dataset.post;
  if (activeClip && activeClip !== next) stopClip(activeClip);
  openClip(next);
  next.scrollIntoView({ block: "center", behavior: "instant" });
  next.querySelector(".player").setAttribute("tabindex", "-1");
  next.querySelector(".player").focus({ preventScroll: true });
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    next
      .querySelector(".player")
      .animate([{ boxShadow: "0 0 0 2px #ff5669" }, { boxShadow: "0 0 0 2px transparent" }], {
        duration: 1300,
      });
  }
}
document.addEventListener(
  "click",
  (event) => {
    if (event.target.closest(".cassette")) {
      shuffleClip();
      return;
    }
    const wide = document.querySelector(".clip-post.wide");
    if (wide) {
      const dismiss = event.target.closest(".dismiss-clip");
      if (dismiss) wide.querySelector(".expand").focus({ preventScroll: true });
      sizeClip(wide, false);
      return;
    }
    if (activeClip && !activeClip.contains(event.target)) stopClip(activeClip);
    const button = event.target.closest(".clip-post .expand");
    if (button) openClip(button.closest(".clip-post"));
  },
  true,
);
document.addEventListener("keydown", (event) => {
  const wide = document.querySelector(".clip-post.wide");
  if (wide && event.key === "Escape") sizeClip(wide, false);
});
