const el = (s) => document.querySelector(s);
function clipCount(m) {
  const count = posts.filter((p) => p.member === m.id).length;
  return count + (count === 1 ? " clip" : " clips");
}
function profileInfo(m) {
  const links = [{ label: "@" + m.id + " ↗", url: "https://x.com/" + m.id }, ...m.links];
  const row = document.createElement("div");
  row.className = "socials";
  for (const link of links) {
    if (!/^https:\/\//i.test(link.url)) continue;
    const a = document.createElement("a");
    a.textContent = link.label;
    a.href = link.url;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    row.append(a);
  }
  return (
    '<section class="member-info"><img class="avatar" src="' +
    m.avatar +
    '" alt=""><div><h1>' +
    m.name +
    "</h1>" +
    row.outerHTML +
    "</div></section>"
  );
}

function render() {
  activeClip = null;
  let [page, id] = location.hash.slice(1).split("/");
  if (!["members", "about", "apply"].includes(page)) page = "archive";
  let current = page === "archive" && members.find((m) => m.id === id);
  document.title = (current ? current.name + " / clips" : page) + " — Addy Boyz";
  document.querySelectorAll("nav a").forEach((a) => {
    const selected = a.hash === "#" + page;
    a.classList.toggle("active", selected);
    if (selected) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  el("#roster").innerHTML =
    '<a class="all ' +
    (!current ? "selected" : "") +
    '" href="#archive"><span class="label">all members</span></a>' +
    members
      .map(
        (m) =>
          '<a class="' +
          (m === current ? "selected" : "") +
          '" href="#archive/' +
          m.id +
          '">' +
          person(m) +
          "</a>",
      )
      .join("");
  const feed = posts.filter((p) => !current || current.id === p.member);
  feed.sort((a, b) => Number(b.tweet === featured) - Number(a.tweet === featured));
  let html =
    '<h1 class="label">' +
    (page === "archive" ? (current ? current.name + " / clips" : "latest posts") : page) +
    "</h1>";
  if (page === "archive") {
    if (current) html = profileInfo(current);
    html +=
      '<span class="totals" aria-live="polite">' +
      feed.length +
      (feed.length === 1 ? " clip" : " clips") +
      (current ? "" : " · " + members.length + " members") +
      "</span>";
    if (!current && feed.length) html += el("#shuffle").innerHTML;
    html +=
      '<div class="clips">' +
      (feed.map(embedPost).join("") || "<p class=feed-note>" + feedMessage + "</p>") +
      "</div>";
  } else if (page === "apply") {
    html += el("#join").innerHTML;
  } else if (page === "members") {
    html += members
      .map(
        (m) =>
          '<a class="panel profile" href="#archive/' +
          m.id +
          '">' +
          person(m) +
          "<em>" +
          clipCount(m) +
          " ↗</em></a>",
      )
      .join("");
  } else html += el("#story").innerHTML;
  el("#content").innerHTML = html;
  el("#roster .selected")?.setAttribute("aria-current", "true");
  window.scrollTo(0, 0);
}
window.onhashchange = () => {
  render();
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
    el("#content").animate([{ opacity: 0 }, { opacity: 1 }], { duration: 230, easing: "ease-out" });
};
render();
loadClips(render);
