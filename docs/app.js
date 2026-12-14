const icons = {
  close: "M5 5l14 14M19 5L5 19",
  down: "m6 9 6 6 6-6",
  find: "M20 20l-5-5 M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0",
  filter: "M3 7h5m4 0h9M3 17h10m4 0h4M8 5h4v4H8zM13 15h4v4h-4z",
  camera: "M3 7h4l2-3h6l2 3h4v13H3z M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0",
  add: "M12 4v16M4 12h16",
  check: "m5 12 4 4L19 6",
  list: "M4 6h3v3H4zM11 7h9M4 15h3v3H4zM11 16h9",
  bag: "M4 7h16l1 14H3zM9 9V5a3 3 0 0 1 6 0v4",
  more: "M5 12h.5M12 12h.5M19 12h.5",
};
const ic = (n) =>
  '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="' +
  icons[n] +
  '"/></svg>';
const riceDescription = "A creamy cleanser with rice bran extract that lathers into a soft foam. Massage a pea-sized amount onto damp skin, then rinse with lukewarm water";
const products = [
  ["Haru", "쌀 거품 클렌저", "Rice Foam Cleanser", "150 ml", "#ebdfc7"],
  ["Somi", "녹차 클렌징 폼", "Green Tea Cleansing Foam", "120 ml", "#ccdac2"],
  ["Namu", "순한 약산성 폼", "Gentle Low pH Foam", "100 ml", "#dbe5eb"],
  ["Somi", "오트 밀크 클렌저", "Oat Milk Cleanser", "150 ml", "#ece5d3"],
  ["Haru", "진정 젤 클렌저", "Calming Gel Cleanser", "100 ml", "#d3e4e1"],
];
const $ = (s) => document.querySelector(s),
  $$ = (s) => Array.from(document.querySelectorAll(s)),
  uid = () => crypto.randomUUID(),
  esc = (x) =>
    String(x ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");
const now = () => new Date().toLocaleDateString(),
  money = (v, c) =>
    Number(v).toLocaleString(undefined, { maximumFractionDigits: 3 }) +
    " " +
    esc(c || ""),
  safe = (s) => (/^https:\/\//i.test(s || "") ? esc(s) : "");
const demo = () => ({
  id: uid(),
  name: "Korea trip",
  groups: ["Susan's foaming cleanser", "Mom's non-foaming cleanser"].map((name, j) => ({
    id: uid(),
    name,
    items: products
      .slice(j ? 3 : 0, j ? 5 : 3)
      .map(([brand, name, en, size, color], i) => ({
        id: uid(),
        name,
        brand,
        en,
        size,
        color,
        type: "Cleanser",
        demo: true,
        desc:
          [
            riceDescription,
            "Green tea foaming wash",
            "Low pH foam wash",
            "Oat cleansing milk",
            "Soothing cleansing gel",
          ][i + j * 3] + ". Sample product for this shopping board.",
        bought: !j && i === 2 ? "Sample purchase" : "",
        offers: [
          {
            price: [14000, 12500, 11000, 18000, 16000][i + j * 3],
            currency: "KRW",
            seller: "Sample online price",
            size,
            date: "Demo",
          },
        ],
      })),
  })),
});
let state,
  db,
  history = [],
  tab = 0,
  f = {},
  q = "",
  stream,
  lock = false;
const board = () => state.boards.find((b) => b.id === state.current),
  groups = () => board().groups,
  all = () => groups().flatMap((g) => g.items),
  get = (id) => all().find((p) => p.id === id),
  group = (p) => groups().find((g) => g.items.includes(p)),
  rank = (p) => "P" + (group(p).items.indexOf(p) + 1);
const sheet = $("#sheet"),
  panel = $("#panel");
let actions = [];
function btn(label, fn, cls = "wide", attrs = "") {
  return `<button type="button" class="${cls}" data-act="${actions.push(fn) - 1}" ${attrs}>${label}</button>`;
}
document.addEventListener("click", (e) => {
  let el = e.target.closest("[data-act]");
  if (el && !lock && !closing) actions[el.dataset.act]?.();
});
function stop() {
  stream?.getTracks().forEach((t) => t.stop());
  stream = null;
}
function close() {
  stop();
  finishSheet();
}
// Dec 14, temporary: product details opens as a drawer over the list on wide screens too. Set to true to bring back the side-by-side panel.
const SIDE_DETAILS = false;
function modal(title, body, back = close) {
  stop();
  const wasOpen=sheet.open;
  startSheet();
  sheet.classList.toggle("details", title === "Product details");
  panel.innerHTML =
    `<div class="head"><h2 id="dialogTitle">${esc(title)}</h2><button id="drawerReview" title="Pin a review note (N)">Notes</button>${btn(title === "Product details" ? ic("close") : "×", goBack, "", 'aria-label="Close"')}</div>` +
    body +
    '<p class="error" id="err" role="alert"></p>';
  let side = SIDE_DETAILS && title === "Product details" && innerWidth >= 1100;
  if (sheet.open && side === sheet.matches(":modal")) sheet.close();
  if (!sheet.open) {
    openedAt = performance.now();
    if (side) sheet.show();
    else sheet.showModal();
  }
  sheet.scrollTop = 0;
  configureSheet(title,back,wasOpen);
}
sheet.oncancel = e => {e.preventDefault();goBack()};
let openedAt = 0;
sheet.onclick = (e) => {
  if(e.target!==sheet)return;
  // A second tap from a double-tap lands on the backdrop while the sheet is still rising; ignore it.
  if(performance.now()-openedAt<450)return;
  const box=sheet.getBoundingClientRect();
  if(e.clientY<box.top||e.clientY>box.bottom||e.clientX<box.left||e.clientX>box.right)goBack();
};
function error(msg) {
  if (sheet.open) {
    $("#err").textContent = msg;
    $("#err").scrollIntoView({ block: "nearest" });
  } else toast(msg);
}
function toast(msg, undo = false) {

  let t = $("#toast");
  t.innerHTML = esc(msg) + (undo ? btn("Undo", revert, "") : "");
  t.className = "on";
  t.innerHTML += btn("×",()=>{t.className="";t.replaceChildren();focusOrigin(origin)},"dismiss",'aria-label="Dismiss message"');
  // Rise from the dock it belongs to; a newer message replaces the old one mid-flight.
  t.getAnimations().forEach(a=>a.cancel());
  if(!reduced())t.animate([{opacity:0,transform:"translate(-50%,12px)"},{opacity:1,transform:"translate(-50%,0)"}],{duration:200,easing:"cubic-bezier(.22,1,.36,1)"});
}
function save(previous = history.at(-1)) {
  if (study) return Promise.resolve();
  return new Promise((ok, no) => {
    let tx = db.transaction("boards", "readwrite");
    tx.objectStore("boards").put({ state, previous }, "data");
    tx.oncomplete = ok;
    tx.onabort = () => no(tx.error);
  });
}
async function change(message, fn, undo = true) {
  if (lock) return;
  lock = true;
  const target=sheet.open?origin:focusKey(document.activeElement);
  const clearKey=sheet.open?formKey():null;
  const editKey=sheet.open?panel.dataset.editor:null;
  const optimistic=/^(Purchased|Purchases recorded|Product removed|Group finished|Group reopened)/.test(message);
  let prior = structuredClone(state);
  try {
    fn();
    if(optimistic){close();render();focusOrigin(target)}
    await save(undo ? prior : history.at(-1));
    if(clearKey)writeLocal(clearKey,null);
    if(editKey && message!=="Product removed")keepDraft(editKey,null);
    if(message==="Purchases recorded")writeLocal(batchKey(),null);
    if(optimistic)pulse();
    if (undo) {
      history.push(prior);
      if (history.length > 10) history.shift();
    }
    if(!optimistic){close();render();focusOrigin(target)}
    toast(message, undo);
  } catch (e) {
    state = prior;
    render();focusOrigin(target);
    error(
      "Could not save changes. Check available browser storage and try again.",
    );
  } finally {
    lock = false;
  }
}
function revert() {
  if (!history.length) return;
  let old = history.at(-1);
  change(
    "Change undone",
    () => {
      state = old;
      history.pop();
      reset();
    },
    false,
  );
}
function reset() {
  q = "";
  $("#query").value = "";
  f = {};
  tab = 0;
}
function picture(p) {
  let src =
    safe(p.image) ||
    (/^data:image\/(jpeg|png|webp);base64,/.test(p.image || "")
      ? esc(p.image)
      : "");
  return `<span class="pic">${src ? `<img src="${src}" referrerpolicy="no-referrer" alt="" onerror="this.replaceWith(document.createTextNode('◇'))">` : p.color ? `<span class="pack" aria-hidden="true" style="background-color:${p.color}">${esc(p.brand)}<i></i></span>` : "◇"}</span>`;
}
function info(p, full = false) {
  let g = group(p);
  return (
    picture(p) +
    `<span class="info"><span class="meta"><b>${esc(p.brand || "Unknown brand")}</b> ${esc(p.size)} ${p.gift ? " · Gift" : ""}<span class="rank">${p.bought ? "Purchased · " : g.items.some((x) => x.bought) ? "Covered by " + g.items.filter((x) => x.bought).map(rank).join(", ") + " · " : ""}${rank(p)}</span></span><div class="name">${esc(p.name)}</div><div class="eng">${esc(p.en)}</div>${full ? `<span class="muted">${esc(g.name)} · ${esc(p.type || "Unknown type")}</span>` : p.type && !g.name.toLowerCase().includes(p.type.toLowerCase()) ? `<small>${esc(p.type)}</small>` : ""}</span>`
  );
}
function row(p, full = false, back = close) {
  let bought = !!p.bought;
  return (
    `<div class="wrap"><div class="behind" aria-hidden="true">${bought ? "" : "Bought, keep shopping"}</div><div class="row ${bought ? "done" : ""}" data-id="${p.id}">` +
    btn(
      `<span class="box">${bought ? ic("check") : ""}</span>`,
      () => (bought ? detail(p, back) : buy(p, back)),
      "tick",
      `aria-label="${bought ? "View purchase" : "Buy and finish group"} · ${esc(p.name)}"`,
    ) +
    btn(info(p, full), () => detail(p, back), "item") +
    "</div></div>"
  );
}
function render() {
  if (sheet.open) close();
  actions = [];
  $("#board").innerHTML = esc(board().name) + " " + ic("down");
  $("#tabs").innerHTML = ["To buy", "Purchased"]
    .map((n, i) =>
      btn(
        ic(i ? "bag" : "list") + n,
        () => {
          const from = tab;
          reset();
          tab = i;
          render();
          $("#tabs .active").focus({preventScroll:true});
          // Content arrives from the side of the tab that was chosen.
          if (from !== i && !reduced())
            $("#groups").animate([{transform:"translateX("+(i>from?24:-24)+"px)",opacity:.4},{transform:"none",opacity:1}],{duration:200,easing:"cubic-bezier(.22,1,.36,1)"});
        },
        "action " + (tab === i ? "active" : ""),
        `aria-pressed="${tab === i}"`,
      ),
    )
    .join("");
  const nav = (icon, label, action) => btn(ic(icon) + label, action, "nav");
  $("footer").innerHTML =
    nav("camera", "Scan", () => camera("find")) +
    nav("add", "Add product", () => edit()) +
    nav("more", "More", menu);
  $("#toast").className = "";
  $("#toast").innerHTML = "";
  list();
}
function match(p) {
  return (
    (!f.brand || f.brand === p.brand) &&
    (!f.type || p.type === f.type) &&
    (!f.gift || p.gift) &&
    [p.name, p.en, p.brand, p.type, p.code, group(p).name]
      .join(" ")
      .toLowerCase()
      .includes(q.trim().toLowerCase())
  );
}
let listTab = null, quietList = false;
function list() {
  scheduleView();
  const before = new Map();
  const flip = !quietList && listTab === tab && !reduced();
  if (flip) for (const r of document.querySelectorAll("main .row[data-id]")) before.set(r.dataset.id, r.getBoundingClientRect().top);
  listTab = tab;
  const anchor = Array.from(document.querySelectorAll("main .row[data-id]")).find(r=>r.getBoundingClientRect().top>=0 && r.getBoundingClientRect().top<innerHeight);
  const anchorTop=anchor?.getBoundingClientRect().top;
  let active = Object.values(f).filter(Boolean).length;
  $("#filters").innerHTML =
    ic("filter") + " Filters" + (active ? " (" + active + ")" : "");
  $("#summary").innerHTML =
    active || q
      ? btn(
          "Clear search and filters",
          () => {
            q = "";
            $("#query").value = "";
            writeLocal(formKey(),null);
          f = {};
            render();
          },
          "link",
        )
      : "";
  $("#groups").innerHTML =
    groups()
      .map((g) => {
        let past = g.items.filter((p) => p.bought);
        if (
          (f.group && f.group !== g.id) ||
          (!tab && (g.closed || (f.none && past.length)))
        )
          return "";
        let items = g.items.filter((p) => !!p.bought === !!tab && match(p));
        if (
          !items.length &&
          !(
            past.length &&
            !tab &&
            !g.closed &&
            !g.items.some((p) => !p.bought) &&
            past.some(match)
          )
        )
          return "";
        let reminder =
          !tab && past.length
            ? `<div class="hint">${ic("check")} ${past.map(rank).join(", ")} purchased. Still looking for ${items.map(rank).join(" or ") || "another option"}.</div>`
            : "";
        const headingAction = tab || !items.length
          ? btn(g.closed ? "Reopen group" : "Finish group", () => toggle(g), "link")
          : `<small>${past.length ? g.items.length - past.length + "/" + g.items.length + " options left" : items.length + (items.length===1?" option":" options")}</small>`;
        return `<div class="group"><div class="title"><h2>${esc(g.name)}</h2>${headingAction}</div>${reminder}${items.map(p=>row(p)).join("")}${tab?"":past.filter(match).map(p=>row(p)).join("")}</div>`;
      })
      .join("") ||
    `<div class="empty"><h2>${f.none ? "No groups without purchases match these filters" : active || q ? "No matching products" : tab ? "No purchases yet" : "Nothing left to buy"}</h2><p class="muted">${active || q ? "Try another name or clear the filters." : tab ? "Your purchases will appear here." : "Add a product or review your shopping groups."}</p>${btn("View groups", manage, "link")}</div>`;
  const follow=anchor&&document.querySelector('main .row[data-id="'+CSS.escape(anchor.dataset.id)+'"]');
  if(follow&&scrollY>0&&document.activeElement!==$("#query"))scrollBy(0,follow.getBoundingClientRect().top-anchorTop);
  // Rows that stay glide from their old place; rows that arrive fade in. Transform and opacity only.
  if (flip && before.size) for (const r of document.querySelectorAll("main .row[data-id]")) {
    const old = before.get(r.dataset.id), wrap = r.parentNode;
    if (old === undefined) wrap.animate([{opacity:0},{opacity:1}],{duration:180,easing:"ease-out"});
    else if (Math.abs(old - r.getBoundingClientRect().top) > 1)
      wrap.animate([{transform:"translateY("+(old - r.getBoundingClientRect().top)+"px)"},{transform:"none"}],{duration:240,easing:"cubic-bezier(.22,1,.36,1)"});
  }
  $("#announce").textContent=$("#groups").querySelectorAll(".row").length+" products shown";
}
function toggle(g) {
  change(
    g.closed ? "Group reopened" : "Group finished",
    () => (g.closed = !g.closed),
  );
}
function check(label, id, val) {
  return `<label class="line"><input type="checkbox" id="${id}" ${val ? "checked" : ""}>${esc(label)}</label>`;
}
function select(label, id, arr, val) {
  return `<label class="field">${label}<select id="${id}">${arr
    .map((x) => {
      let [k, n] = Array.isArray(x) ? x : [x, x];
      return `<option value="${esc(k)}" ${val == k ? "selected" : ""}>${esc(n)}</option>`;
    })
    .join("")}</select></label>`;
}
const val = (id) => $("#" + id).value.trim(),
  checked = (id) => $("#" + id).checked;
function field(label, id, value = "", kind = "text", extra = "") {
  return `<label class="field">${label}<input id="${id}" type="${kind}" value="${esc(value)}" ${extra}></label>`;
}
function filters() {
  let opts = (k) => [
    ["", "All"],
    ...new Set(
      all()
        .map((p) => p[k])
        .filter(Boolean),
    ),
  ];
  modal(
    "Filters",
    select(
      "Shopping group",
      "gr",
      [["", "All"], ...groups().map((g) => [g.id, g.name])],
      f.group,
    ) +
      select("Product type", "type", opts("type"), f.type) +
      select("Brand", "brand", opts("brand"), f.brand) +
      check("Gifts only", "gift", f.gift) +
      (tab ? "" : check("Groups with no purchases", "none", f.none)) +
      btn(
        "Apply filters",
        () => {
          writeLocal(formKey(),null);
          f = {
            group: val("gr"),
            type: val("type"),
            brand: val("brand"),
            gift: checked("gift"),
            none: !tab && checked("none"),
          };
          close();
          render();
        },
        "primary",
      ) +
      btn("Clear filters", () => {
        writeLocal(formKey(),null);
        f = {};
        close();
        render();
      }),
  );
}
function boards() {
  modal(
    "Shopping boards",
    state.boards
      .map((b) =>
        btn(
          esc(b.name) + (b === board() ? ic("check") : ""),
          () =>
            change(
              "Board opened",
              () => {
                state.current = b.id;
                reset();
              },
              false,
            ),
          "line",
        ),
      )
      .join("") +
      field("New board name", "newBoard") +
      btn(
        "Create board",
        () => {
          let name = val("newBoard");
          if (!name) return issue($("#newBoard"),"Enter a board name.");
          change("Board created", () => {
            state.current = uid();
            state.boards.push({ id: state.current, name, groups: [] });
            reset();
          });
        },
        "primary",
      ),
  );
}
function manage() {
  modal(
    "Shopping groups",
    groups()
      .map((g) =>
        btn(
          esc(g.name) +
            " · " +
            (g.closed ? "Finished" : g.items.length + " saved"),
          () =>
            modal(
              g.name,
              g.items.map((p) => row(p, true, manage)).join("") +
                btn(g.closed ? "Reopen group" : "Finish group", () =>
                  toggle(g),
                ) +
                field("Group name", "rename", g.name) +
                btn("Rename", () => {
                  let name = val("rename");
                  if (!name)return issue($("#rename"),"Enter a group name.");
                  change("Group renamed", () => (g.name = name));
                }),
              manage,
            ),
          "line",
        ),
      )
      .join("") +
      field("New group name", "newGroup") +
      btn(
        "Create group",
        () => {
          let name = val("newGroup");
          if (name)
            change("Group created", () =>
              groups().push({ name, id: uid(), items: [] }),
            );
          else issue($("#newGroup"),"Enter a group name.");
        },
        "primary",
      ),
  );
}
function menu() {
  modal(
    "Board options",
    btn("Switch or create board", boards) +
      btn("Manage groups", manage) +
        btn("Record purchases from photos", () => camera("buy")) +
      (history.length ? btn("Undo last change", revert) : "") +
      '<p class="muted">Check a product to finish its group. Swipe left to buy and keep shopping, or tap the product for both options. ' + (sample ? "This demo resets on reload." : "Changes stay in this browser.") + ' Korea trip starts with fictional sample products and prices.</p>',
  );
}
function purchase(p, finish) {
  change(
    finish ? "Purchased · group finished" : "Purchased · group stays open",
    () => {
      p.bought = now();
      group(p).closed = finish;
    },
  );
}
function buy(p, back = close) {
  let g = group(p),
    others = g.items.filter((x) => x !== p && !x.bought);
  modal(
    "Finished shopping for " + g.name + "?",
    `<div class="hero" data-id="${p.id}">${info(p, true)}</div><p>${others.length ? "Finishing hides " + others.map(rank).join(", ") + " from To buy. Their details stay saved." : "This is the last pending option."}</p>` +
      btn("Bought, finish group", () => purchase(p, true), "primary") +
      btn("Bought, keep shopping", () => purchase(p, false)) +
      btn("Cancel", back),
    back,
  );
}
function offers(p) {
  return (
    (p.offers || [])
      .map(
        (o) =>
          `<div class="note"><div class="split"><strong>${safe(o.url) ? `<a target="_blank" rel="noreferrer" href="${safe(o.url)}">${esc(o.seller || "Product page")}</a>` : esc(o.seller || "Saved offer")}</strong><span class="price">${money(o.price, o.currency)}</span></div><small>${esc(o.size || "Variant unknown")} · ${esc(o.date)}</small>${p.store ? "<p>" + money(p.store, p.cur) + " in store · " + (o.currency && o.currency === p.cur && o.size && o.size === p.size ? (+o.price === +p.store ? "Same listed price" : money(Math.abs(o.price - p.store), o.currency) + " lower " + (+o.price > +p.store ? "in store" : "online")) : "Check currency and size") + "</p>" : ""}</div>`,
      )
      .join("") || '<p class="muted">Online price unavailable</p>'
  );
}
icons.pen='M4 16 15 5l4 4L8 20l-5 1z M15 5l2-2a1 1 0 0 1 2 0l2 2a1 1 0 0 1 0 2l-2 2'

function detail(p, back = close) {
  const g = group(p);
  const price = (p.offers || [])
    .filter(o => o.size === p.size && o.currency === p.offers[0].currency)
    .sort((a,b) => a.price - b.price)[0];
  const url = safe(price?.url || p.url);
  const amount = price ? "From " + money(price.price, price.currency) : "Price unavailable";
  const cost = url ? `<a href="${url}" target="_blank" rel="noreferrer">${price ? amount : "Product page"}</a>` : amount;
  let description = p.demo && p.desc ? p.desc.split(". Sample product")[0].replace(/\.?$/, ".") : p.desc;
  if (p.demo && description === "Rice foam wash.") description = riceDescription + ".";
  const choices = g.items.filter(x => x !== p).map(x =>
    btn(info(x, true) + (x.offers?.length ? "<small>" + money(x.offers[0].price, x.offers[0].currency) + "</small>" : ""),
      () => {
        const top=sheet.scrollTop, index=g.items.filter(item=>item!==p).indexOf(x);
        detail(x,()=>{detail(p,back);sheet.scrollTop=top;$$(".choiceRow")[index]?.focus({preventScroll:true})});
      }, "choiceRow")
  ).join("");
  modal("Product details",
    // Dec 15 (Sam): the top status button was removed; the one pinned at the bottom of the drawer is the only one.
    '<div class="inline detailTools">' +
    btn(ic("pen"), () => edit(p,{},()=>{detail(p,back);$(".pencil").focus({preventScroll:true})}), "pencil", 'aria-label="Edit product, priority and currency"') + '</div>' +
    `<div class="studyProduct" data-id="${p.id}">${info(p,true).replace("Purchased · ","")}<div class="cost">${cost}</div></div>` +
    '<p class="studyDesc">' + esc(description || "") + '</p>' +
    (p.notes ? '<div class="note">' + esc(p.notes) + '</div>' : "") +
    '<div class="inline studyOther"><h3>Other choices</h3>' +
    btn("", () => toggle(g), "link") + '</div>' + (choices || '<small>No other choices</small>') +
    // Phones only (CSS): the same status control pinned within thumb reach.
    '<div class="statusDock">' + btn("", toggleStatus, "statusBtn") + '</div>',
    back,
  );
  const statuses = $$("#panel .statusBtn"), finish = $(".studyOther .link");
  function paint() {
    for (const status of statuses) {
    status.setAttribute("aria-pressed", Boolean(p.bought));
    status.innerHTML = "<span>" + ic(p.bought ? "check" : "bag") + (p.bought ? "Purchased" : "To Buy") + "</span>";
    status.setAttribute("aria-label",(p.bought?"Purchased":"To Buy")+" · "+p.name);
    status.setAttribute("aria-keyshortcuts","Space");
    status.title = p.bought ? "Move back to To Buy" : "Mark as purchased and keep shopping";
    }
    finish.hidden = !p.bought;
    finish.textContent = g.closed ? "Reopen group" : "Finish group";
  }
  async function toggleStatus() {
    lock = true;
    const prior = structuredClone(state), bought = p.bought, closed = g.closed;
    try {
      p.bought = bought ? "" : now();
      if (bought) g.closed = false;
      paint();list();
      await save(prior);
      history.push(prior);
      if (history.length > 10) history.shift();
      if(p.bought)pulse();
    } catch {
      p.bought = bought;
      g.closed = closed;
      paint();list();
      error("Could not save your purchase. Please try again.");
    } finally {
      lock = false;
    }
  }
  paint();
}
async function post(path, body) {
  if (!useLocalServer && path==="product") return readPublicPage(body);
  let res = await fetch("/" + path, {
    signal: AbortSignal.timeout(35000),
    method: "POST",
    body,
    headers: { "X-Omni": "1" },
  });
  if (!res.ok) throw Error();
  return res.json();
}
async function compress(file, width = 1600) {
  let image = await createImageBitmap(file),
    c = document.createElement("canvas"),
    scale = Math.min(1, width / Math.max(image.width, image.height));
  c.width = image.width * scale;
  c.height = image.height * scale;
  let ctx = c.getContext("2d");
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(image, 0, 0, c.width, c.height);
  image.close();
  return c.toDataURL("image/jpeg", 0.84);
}
const scan = async (image, mode) => !useLocalServer ? readImage(image,mode) : post("scan", await (await fetch(image)).blob());
function edit(original = null, seed = {}, returnTo = close) {
  let draft = original ? structuredClone(original) : { offers: [], ...seed },
    g = original ? group(original) : null,
    pos = original ? g.items.indexOf(original) + 1 : 0,
    offer = {},
    message = "",
    lines = [];
  const key=draftKey(original);
  const saved=!study&&!Object.keys(seed).length&&drafts[key];
  if(saved){
    draft={...draft,...structuredClone(saved.draft)};
    if(original)draft.bought=original.bought;
    g=groups().find(x=>x.id===saved.groupId)||saved.newGroup||g;
    pos=saved.pos;offer={...saved.offer};lines=saved.lines;
    message="Unfinished edits restored.";
  }
  function remember(){
    if(study || !$("#name") || panel.dataset.editor!==key)return;
    read();
    const fresh=g&&!groups().includes(g)?g:null;
    keepDraft(key,{draft:structuredClone(draft),offer,pos,groupId:g?.id,newGroup:fresh,lines});
  }
  const keys = [
    "name",
    "en",
    "brand",
    "size",
    "type",
    "code",
    "url",
    "desc",
    "notes",
    "imageLink",
  ];
  function read() {
    for (let key of keys) draft[key] = val(key);
    draft.gift = checked("gift");
    pos = +val("priority");
    offer = {
      seller: val("seller"),
      price: val("price"),
      currency: val("currency").toUpperCase(),
      size: val("variant"),
      url: val("offerLink"),
      date: now(),
    };
  }
  function pushOffer() {
    if (!offer.price) {
      if($("#price")?.validity.badInput){
        issue($("#price"),"Enter a number for the price.");
        return false;
      }
      return true;
    }
    if (
      +offer.price < 0 ||
      !offer.currency ||
      !offer.seller ||
      (offer.url && !safe(offer.url))
    ) {
      issue(!offer.seller?$("#seller"):!offer.currency?$("#currency"):+offer.price<0?$("#price"):$("#offerLink"),
        "Add a source, currency and nonnegative price. Use HTTPS for links.");
      return false;
    }
    draft.offers.push({
      ...offer,
      size: offer.size || draft.size,
      url: offer.url || draft.url,
    });
    offer = {};
    return true;
  }
  function suggest() {
    if (!g && draft.type) {
      let choices = groups().filter(
        (x) => !x.closed && x.name.toLowerCase() === draft.type.toLowerCase(),
      );
      if (choices.length === 1) g = choices[0];
    }
  }
  function choose() {
    read();
    modal(
      "Add to group",
      btn(ic("add") + " Create another group", () =>
        modal(
          "New group",
          field("Group name", "fresh", draft.type) +
            btn(
              "Use group",
              () => {
                if (!val("fresh")) return issue($("#fresh"),"Enter a group name.");
                g = { id: uid(), name: val("fresh"), items: [] };
                writeLocal(formKey(),null);
                pos = 1;
                form();
              },
              "primary",
            ),
          form,
        ),
      ) +
        groups()
          .map((x) =>
            btn(
              (x.items[0] ? picture(x.items[0]) : "") +
                esc(x.name) +
                (x.closed ? " · Reopen to add" : "") +
                (x === g ? ic("check") : ""),
              () => {
                if (g !== x) pos = 0;
                g = x;
                form();
              },
              "line",
            ),
          )
          .join(""),
      form,
    );
  }
  async function loadPage() {
    read();
    if (!safe(draft.url)) return issue($("#url"),"Paste a public HTTPS product link.");
    let current = $("#fetching");
    current.textContent = "Reading product page…";
    try {
      let data = await post("product", draft.url);
      if (!current.isConnected) return;
      for (let k of ["brand", "name", "size", "type", "code", "desc", "image"])
        if (
          typeof data[k] === "string" &&
          data[k] &&
          (k !== "image" || safe(data[k]))
        )
          draft[k] = data[k].trim().slice(0, 2500);
      draft.imageLink = safe(draft.image) ? draft.image : "";
      draft.origin = "Imported from product page · " + now();
      if (data.price)
        offer = {
          ...offer,
          price: data.price,
          currency: data.currency || "",
          seller: data.seller,
          size: draft.size,
          url: draft.url,
        };
      message = "Review the page details and verify the price and variant.";
      suggest();
      form();
    } catch {
      current.textContent =
        "This page could not be read. Some stores block imports. Add a screenshot or enter the details below.";
    }
  }
  async function photo(file, ocr) {
    if (!file) return;
    read();
    let node = $("#fetching");
    node.textContent = "Reading image…";
    try {
      draft.image = await compress(file, ocr ? 1600 : 600);
      draft.imageLink = "";
      if (ocr) {
        let hits = await scan(draft.image);
        lines = hits.filter((h) => !h.code).map((h) => h.text);
        let names = lines.filter(
          (s) => s.length > 2 && !/[₩$€£]|[0-9]원/.test(s),
        );
        draft.name =
          names.find((s) => /[가-힣]/.test(s)) || names[0] || draft.name;
        draft.en =
          names.find((s) => s !== draft.name && /[a-z]{3}/i.test(s)) ||
          draft.en;
        draft.brand =
          draft.brand ||
          names.find(
            (s) =>
              s !== draft.name &&
              s !== draft.en &&
              s.length < 30 &&
              !/[0-9]/.test(s),
          ) ||
          "";
        draft.code = hits.find((h) => h.code)?.text || draft.code;
        draft.size =
          lines.join(" ").match(/[0-9.]+\s*(?:ml|oz|g)\b/i)?.[0] || draft.size;
        let price = lines
          .join(" ")
          .match(/(?:₩|KRW|\$|USD)\s*[\d,.]+|[\d,]+\s*원/i)?.[0];
        if (price)
          offer = {
            seller: "Screenshot",
            price: price.replace(/[^0-9.]/g, ""),
            currency: /USD|\$/.test(price) ? "USD" : "KRW",
          };
        draft.origin = "Screenshot · " + now();
        message =
          "Check the suggested fields. Pick the correct name from the detected text.";
        if (/cleanser|클렌|세안/i.test(lines.join(" ")))
          draft.type = "Cleanser";
        suggest();
      }
    } catch {
      message = "Could not read the image. Enter the details manually.";
    }
    if (node.isConnected) form();
  }
  function finish(force = false) {
    read();
    if (!draft.name) {
      issue($("#name"),"Enter a product name.");
      return;
    }
    if (!g) return choose();
    if (
      (draft.url && !safe(draft.url)) ||
      (draft.imageLink && !safe(draft.imageLink))
    )
      return issue(draft.url&&!safe(draft.url)?$("#url"):$("#imageLink"),"Use a link starting with https://");
    let dupe = all().find(
      (x) =>
        x !== original &&
        ((draft.code && draft.code === x.code) ||
          (x.name === draft.name &&
            x.brand === draft.brand &&
            x.size === draft.size)),
    );
    if (dupe && !force)
      return modal(
        "Already saved?",
        `<div class="hero">${info(dupe, true)}</div>` +
          btn("Edit saved product", () => edit(dupe)) +
          btn("Save as separate entry", () => {
            form();
            finish(true);
          }),
        form,
      );
    if (!pushOffer()) return;
    if (draft.imageLink) draft.image = draft.imageLink;
    else if (safe(draft.image)) draft.image = "";
    if (!draft.id) draft.id = uid();
    change(original ? "Changes saved" : "Product added", () => {
      if (original) {
        let old = group(original);
        old.items.splice(old.items.indexOf(original), 1);
      }
      if (!groups().includes(g)) groups().push(g);
      if (!draft.bought) g.closed = false;
      g.items.splice(pos - 1, 0, draft);
      reset();
    });
  }
  function form() {
    let max = (g?.items.length || 0) + (g?.items.includes(original) ? 0 : 1);
    pos = Math.min(pos || max, max);
    modal(
      original ? "Edit product" : "Add product",
      field("Product URL", "url", draft.url, "url", 'placeholder="https://…"') +
        '<div class="pair">' +
        btn("Read link", loadPage) +
        btn("Use screenshot", () => $("#shot").click()) +
        '</div><input hidden id="shot" type="file" accept="image/*"><p id="fetching" class="muted">' +
        esc(message) +
        "</p>" +
        (lines.length
          ? select("Detected text · choose a name", "detected", [
              ["", "Choose a line"],
              ...lines,
            ])
          : "") +
        '<div class="choice">' +
        picture(draft) +
        btn("Choose product image", () => $("#photo").click(), "link") +
        '</div><input hidden id="photo" type="file" accept="image/*">' +
        field("Original product name", "name", draft.name) +
        field("English name, if available", "en", draft.en) +
        '<div class="pair">' +
        field("Brand", "brand", draft.brand) +
        field("Size or variant", "size", draft.size) +
        "</div>" +
        field("Product type", "type", draft.type) +
        btn(
          esc(
            g
              ? g.name + (g.closed && !draft.bought ? " · Reopen group" : "")
              : "Choose or create a group",
          ) +
            " " +
            ic("down"),
          choose,
        ) +
        select(
          "Priority",
          "priority",
          Array.from({ length: max }, (_, i) => [i + 1, "P" + (i + 1)]),
          pos,
        ) +
        check("Gift", "gift", draft.gift) +
        '<label class="field">Description<textarea id="desc">' +
        esc(draft.desc) +
        "</textarea></label>" +
        field("Personal notes", "notes", draft.notes) +
        "<details><summary>Barcode and image link</summary>" +
        field("Barcode number", "code", draft.code) +
        field(
          "Image URL",
          "imageLink",
          draft.imageLink ?? (safe(draft.image) ? draft.image : ""),
        ) +
        "</details><h3>Online prices</h3>" +
        draft.offers
          .map(
            (o, i) =>
              offers({ offers: [o] }) +
              btn(
                "Remove offer",
                () => {
                  read();
                  draft.offers.splice(i, 1);
                  form();
                },
                "link",
              ),
          )
          .join("") +
        field("Retailer or source", "seller", offer.seller) +
        '<div class="pair">' +
        field(
          "Online price",
          "price",
          offer.price,
          "number",
          'min="0" step="any"',
        ) +
        field("Currency", "currency", offer.currency ?? "KRW") +
        "</div>" +
        field("Offer size or variant", "variant", offer.size || draft.size) +
        field("Offer link", "offerLink", offer.url, "url") +
        btn("Add another offer", () => {
          read();
          if (pushOffer()) {
            form();
            $("#seller").focus();
          }
        }) +
        (original ? btn("Remove product", () =>
          change("Product removed", () => {
            const items=group(original).items;
            items.splice(items.indexOf(original),1);
          }), "wide removeProduct") : "") +
        '<div class="savebar">' +
        btn(
          original ? "Save changes" : "Save product",
          () => finish(),
          "primary",
        ) +
        "</div>",returnTo,
    );
    activeRoute.id=original?.id;
    panel.dataset.editor=key;
    panel.oninput=remember;
    panel.onchange=remember;
    if(saved||!original&&(draft.name||draft.image||g)||original&&g!==group(original)||message||draft.offers.length!==(original?.offers.length||0))remember();
    $("#shot").onchange = (e) => photo(e.target.files[0], true);
    $("#photo").onchange = (e) => photo(e.target.files[0], false);
    if ($("#detected"))
      $("#detected").onchange = () => {$("#name").value = val("detected");remember()};
  }
  form();
}
const norm = (s) =>
  String(s || "")
    .toLowerCase()
    .replace(/[^a-z0-9가-힣]/g, "");
function matches(hits, mode) {
  let found = [];
  for (let p of all()) {
    let h = hits.find((h) => h.code && p.code && h.text === p.code);
    if (!h && mode !== "code") {
      const words = hits.filter((x) => !x.code);
      h = words.find((x) =>
        [p.name, p.en].some(
          (n) => norm(n).length >= 3 && norm(x.text).includes(norm(n)),
        ),
      );
      if (!h)
        h = words.find((x) =>
          [p.name, p.en].some(
            (n) =>
              norm(n).length >= 5 &&
              norm(x.text).length >= 3 &&
              norm(n).startsWith(norm(x.text)) &&
              words.some(
                (y) =>
                  y !== x &&
                  Math.abs(x.x - y.x) < 0.14 &&
                  Math.abs(x.y - y.y) < 0.14 &&
                  norm(x.text + y.text).includes(norm(n)),
              ),
          ),
        );
    }
    if (h) found.push({ p, h });
  }
  return found;
}
function batchKey(){return "omni.matches."+state.current}
function savedPicks(){
  return new Set((study?[]:loadLocal(batchKey())||[]).filter(id=>get(id)&&!get(id).bought));
}
function camera(mode, frames = [], selection = mode==="buy"?savedPicks():new Set()) {
  let batch = mode === "buy",
    code = mode === "code";
  modal(
    batch ? "Record purchases" : "Scan",
    (batch ? "" : '<div class="scanModes" role="group" aria-label="Scan mode"><button type="button" data-mode="find">Shelf</button><button type="button" data-mode="code">Barcode</button></div>') +
    `<p id="scanHelp">${batch ? "Photograph purchases together or one at a time. Review each match before saving." : ""}</p><video autoplay muted playsinline hidden></video><p id="cammsg" class="muted">Opening camera…</p><input id="upload" type="file" accept="image/*" multiple hidden>` +
      btn(
        "Take photo",
        () => {
          let v = $("video");
          if (!v?.videoWidth)
            return error("Camera unavailable. Upload an image instead.");
          let c = document.createElement("canvas");
          c.width = v.videoWidth;
          c.height = v.videoHeight;
          c.getContext("2d").drawImage(v, 0, 0);
          c.toBlob((b) => process([b]), "image/jpeg", 0.9);
        },
        "primary",
        'id="shutter" disabled',
      ) +
      btn("Upload photos", () => $("#upload").click()) +
      (batch
        ? btn("Select products manually", () => review(mode, frames, selection))
        : btn("Search by name", () => {
            close();
            $("#query").focus();
          })),
  );
  if (!batch) {
    const modes = $$(".scanModes button");
    function chooseMode(next) {
      mode = next;
      code = mode === "code";
      modes.forEach(button => button.setAttribute("aria-pressed", button.dataset.mode === mode));
      $("#scanHelp").textContent = code
        ? "Center a barcode to look up its saved number."
        : "Photograph the display. Keep product names readable.";
    }
    modes.forEach(button => button.onclick = () => chooseMode(button.dataset.mode));
    chooseMode(mode);
  }
  let video = $("video"),
    msg = $("#cammsg");
  video.style.display = "none";
  async function process(files) {
    if (!files.length) return;
    stop();
    modal("Reading labels", '<p id="processing">Checking saved products…</p>');
    let token = $("#processing");
    for (let file of files) {
      if (!token.isConnected) return;
      try {
        let image = await compress(file, 2100),
          hits = await scan(image, mode);
        frames.push({ image, hits, found: matches(hits, mode) });
      } catch {
        frames.push({ failed: true, found: [], hits: [] });
      }
    }
    if (token.isConnected) {pulse();review(mode, frames, selection);}
  }
  $("#upload").onchange = (e) => process([...e.target.files]);
  (async () => {
    try {
      let started = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 } },
        audio: false,
      });
      if (!video.isConnected) {
        started.getTracks().forEach((t) => t.stop());
        return;
      }
      stream = started;
      video.srcObject = stream;
      video.style.display = "block";
      video.onloadedmetadata = () => {
        if (video.isConnected) {
          $("#shutter").disabled = false;
          msg.textContent = "";
        }
      };
    } catch {
      if (video.isConnected) {
        msg.textContent =
          "Camera unavailable. Upload a photo or use manual search.";
        $("#shutter").style.display = "none";
      }
    }
  })();
}
function review(mode, frames, selection = new Set()) {
  let batch = mode === "buy",
    results = [...new Set(frames.flatMap((x) => x.found.map((y) => y.p)))],
    codes = [
      ...new Set(
        frames.flatMap((x) => x.hits.filter((h) => h.code).map((h) => h.text)),
      ),
    ];
  function jump(p) {
    let target = $("#hit" + p.id);
    target?.querySelector("input,button")?.focus({preventScroll:true});
    target?.scrollIntoView({ block: "center" });
    target?.classList.add("highlight");
    setTimeout(() => target?.classList.remove("highlight"), 1500);
  }
  let photos = frames
    .map((frame) =>
      frame.failed
        ? "<p>Image could not be read. Try a clearer photo.</p>"
        : `<div class="frame"><img src="${frame.image}" alt="Captured products">${frame.found.map(({ p, h }) => btn(String(results.indexOf(p) + 1), () => jump(p), "marker", `aria-label="Match ${results.indexOf(p)+1}, ${esc(p.name)}" style="left:clamp(22px,${h.x*100}%,calc(100% - 22px));top:clamp(22px,${h.y*100}%,calc(100% - 22px))"`)).join("")}</div>`,
    )
    .join("");
  function choices(arr) {
    return arr
      .map(
        (p) =>
          `<div class="choice" id="hit${p.id}">${results.includes(p) ? results.indexOf(p) + 1 : ""}${batch && !p.bought ? `<input type="checkbox" aria-label="Select ${esc(p.name)}" data-pick="${p.id}" ${selection.has(p.id) ? "checked" : ""}>` : ""}${batch ? `<div class="row">${info(p, true)}</div>` : row(p, true, () => review(mode, frames, selection))}</div>`,
      )
      .join("");
  }
  modal(
    batch ? "Review purchases" : mode === "code" ? "Barcode matches" : "Shelf matches",
    photos +
      (codes.length
        ? "<p>Codes read · " + esc(codes.join(", ")) + "</p>"
        : "") +
      (results.length
        ? "<p>Check names and sizes. Numbers mark visible labels.</p>"
        : frames.length
          ? "<p>No confident matches. Try a closer photo or select a saved product below.</p>"
          : "") +
      choices(results) +
      btn("Take another photo", () => camera(mode, frames, selection)) +
      "<details " +
      (!results.length ? "open" : "") +
      "><summary>All other saved products</summary>" +
      choices(all().filter((p) => !results.includes(p))) +
      "</details>" +
      (batch
        ? btn(
            "Review purchases",
            () => {
              if (!selection.size)
                return error("Choose at least one unpurchased item.");
              confirmBatch([...selection].map(get), () =>
                review(mode, frames, selection),
              );
            },
            "primary",
            'id="nextBatch"',
          )
        : "") +
      btn("Add unmatched product", () =>
        edit(null, {
          code: codes.length === 1 ? codes[0] : "",
          image: frames[0]?.image,
        }),
      ),
  );
  if (batch) {
    function update() {
      $("#nextBatch").textContent = "Review purchases (" + selection.size + ")";
    }
    update();
    $$("[data-pick]").forEach(
      (x) =>
        (x.onchange = () => {
          if (x.checked) selection.add(x.dataset.pick);
          else selection.delete(x.dataset.pick);
          writeLocal(batchKey(),[...selection]);
          update();
        }),
    );
  }
}
function confirmBatch(items, back) {
  let affected = [...new Set(items.map(group))];
  modal(
    "Confirm purchases",
    affected
      .map(
        (g) =>
          "<h3>" +
          esc(g.name) +
          "</h3>" +
          items
            .filter((p) => group(p) === g)
            .map((p) => '<div class="row">' + info(p, true) + "</div>")
            .join("") +
          select(
            "After purchase",
            "g" + g.id,
            [
              ["", "Choose an action"],
              ["keep", "Keep shopping"],
              ["finish", "Finish group"],
            ],
            "",
          ),
      )
      .join("") +
      btn(
        "Confirm " + items.length + " purchased",
        () => {
          let choices = affected.map(
            (g) => document.getElementById("g" + g.id).value,
          );
          if (choices.includes(""))
            return issue(document.getElementById("g"+affected[choices.indexOf("")].id),"Choose what to do with this group.");
          change("Purchases recorded", () => {
            for (let p of items) p.bought = now();
            affected.forEach((g, i) => (g.closed = choices[i] === "finish"));
          });
        },
        "primary",
      ) +
      btn("Back to matches", back),
    back,
  );
}
let swipe,
  prevent = false;
document.addEventListener("keydown", (e) => {
  if (!e.defaultPrevented && e.key === "Escape" && sheet.open && !sheet.matches(":modal")) goBack();
});
document.addEventListener("pointerdown", (e) => {
  if (document.body.classList.contains("nt-select-mode")) return;
  let el = e.target.closest(".row[data-id]:not(.done)");
  if (el) swipe = { el, x: e.clientX, y: e.clientY };
});
document.addEventListener("pointermove", (e) => {
  if (!swipe) return;
  let { el, x, y } = swipe,
    dx = x - e.clientX;
  if (Math.abs(y - e.clientY) > 20 && !swipe.moving) {
    swipe = null;
    return;
  }
  if (dx > 12 || swipe.moving) {
    swipe.moving = true;
    if (!el.hasPointerCapture(e.pointerId)) try { el.setPointerCapture(e.pointerId); } catch {}
    el.parentNode.classList.add("swiping");
    if(!reduced())el.style.transform = "translateX(-" + Math.max(0, dx) + "px)";
  }
});
function release(e) {
  if (!swipe) return;
  let { el, x, moving } = swipe;
  swipe = null;
  el.parentNode.classList.remove("swiping");
  const commit = moving && e.type === "pointerup" && x - e.clientX > el.offsetWidth * 0.58;
  if(moving&&!reduced()&&!commit)
    el.animate([{transform:el.style.transform||"none"},{transform:"none"}],{duration:190,easing:"ease-out"});
  if (moving) {
    prevent = true;
    setTimeout(() => (prevent = false), 350);
  }
  if (commit) {
    const p = get(el.dataset.id);
    if (reduced()) { el.style.transform = ""; purchase(p, false); return; }
    // Finish the gesture: the row keeps travelling left, then the list updates.
    el.parentNode.classList.add("swiping");
    el.animate([{transform:el.style.transform||"none"},{transform:"translateX(-100%)"}],{duration:160,easing:"ease-out",fill:"forwards"}).onfinish = () => purchase(p, false);
    return;
  }
  el.style.transform = "";
}
document.addEventListener("pointerup", release);
document.addEventListener("pointercancel", release);
document.addEventListener(
  "click",
  (e) => {
    if (prevent) {
      e.stopImmediatePropagation();
      prevent = false;
    }
  },
  true,
);

$("#board").onclick = boards;
$("#search").insertAdjacentHTML("afterbegin", ic("find"));
$("#filters").onclick = filters;
$("#query").oninput = (e) => {
  if (sheet.open) close();
  q = e.target.value;
  quietList = true;
  list();
  quietList = false;
};
function fail() {
  $("#groups").innerHTML =
    '<p class="empty">Saved boards could not be opened. Check browser storage and reload.</p>';
}
const sample = new URLSearchParams(location.search).has("demo");
const study = sample ? "D" : new URLSearchParams(location.search).get("study")?.match(/^[ABCD]$/)?.[0];
if(study){
 const script=document.createElement('script');
 script.src='./study.js';

 document.body.append(script);
}else{
const req = indexedDB.open("omnicart-v1", 1);
req.onupgradeneeded = () => req.result.createObjectStore("boards");
req.onerror = fail;
req.onsuccess = () => {
  db = req.result;
  let read = db.transaction("boards").objectStore("boards").get("data");
  read.onerror = fail;
  read.onsuccess = async () => {
    try {
      state = read.result?.state || read.result;
      if (read.result?.previous) history = [read.result.previous];
      if (!state) {
        let b = demo();
        state = { boards: [b], current: b.id };
        await save();
      }
      const tx=db.transaction("boards").objectStore("boards");
      const cursor=tx.openCursor(IDBKeyRange.bound("edit:","edit:\uffff"));
      cursor.onsuccess=()=>{
        const row=cursor.result;
        if(row){drafts[row.key.slice(5)]=row.value;row.continue()}
        else restoreView();
      };
      cursor.onerror=fail;
    } catch {
      fail();
    }
  };
};

}

// Interaction state is local to this browser. Studies never write to the live board.
const motion = matchMedia("(prefers-reduced-motion: reduce)");
const reduced = () => motion.matches || document.documentElement.classList.contains("reduceMotion");
motion.addEventListener("change",()=>{
  if(motion.matches)document.getAnimations().forEach(a=>{if(Number.isFinite(a.effect?.getTiming().duration))a.finish()});
});
const root = document.documentElement;
const sizes = new ResizeObserver(entries => {
  for (const e of entries) {
    if (!e.target.isConnected) continue;
    if (e.target === probe) root.classList.toggle("largeText",e.contentRect.width >= 21);
    else root.style.setProperty(e.target === $("footer") ? "--dock" : "--cap",e.target.offsetHeight+"px");
  }
});
const probe = document.createElement("div");
probe.style.cssText = "position:absolute;top:0;width:1rem;height:0;pointer-events:none";
document.body.append(probe);
sizes.observe(probe);
sizes.observe($("footer"));
function viewport(){
  const v=window.visualViewport;
  root.style.setProperty("--view",v.height+"px");
  root.style.setProperty("--kb",Math.max(0,innerHeight-v.height-v.offsetTop)+"px");
  const el=document.activeElement;
  if(el.matches("input,textarea,select")) requestAnimationFrame(()=>{
    el.scrollIntoView({block:"nearest"});
    const pop=el.closest(".nt-popover");
    if(pop)pop.style.top=Math.max(6,v.offsetTop+v.height-pop.offsetHeight-8)+"px";
  });
}
if(window.visualViewport) {
  visualViewport.addEventListener("resize",viewport);
  viewport();
}
const pulse=()=>{if(!reduced() && matchMedia("(pointer:coarse)").matches) navigator.vibrate?.(12)};
let origin, currentBack, closing, activeRoute, restoring=false, navigating=false, lastSheet;
const web=window.history;
const toastSize=new ResizeObserver(()=>root.style.setProperty("--notice",$("#toast").offsetHeight+"px"));
toastSize.observe($("#toast"));
web.scrollRestoration="manual";
const storeKey="omni.view.v2";
const loadLocal=key=>{try{return JSON.parse(localStorage.getItem(key))}catch{return null}};
function writeLocal(key,value){
  if(study) return;
  try {if(value==null)localStorage.removeItem(key);else localStorage.setItem(key,JSON.stringify(value))}
  catch {$("#announce").textContent="Storage is full. Keep this page open until you save."}
}
const formKey=()=> "omni.fields."+state.current+"."+$("#dialogTitle")?.textContent;
function snapshotView(){
  if(study||!state||restoring) return;
  writeLocal(storeKey,{id:state.current,tab,q,f,y:scrollY,route:sheet.open?activeRoute:null,top:sheet.scrollTop});
}
let viewFrame;
function scheduleView(){
  cancelAnimationFrame(viewFrame);
  viewFrame=requestAnimationFrame(snapshotView);
}
window.addEventListener("pagehide",snapshotView);
window.addEventListener("scroll",scheduleView,{passive:true});
sheet.addEventListener("scroll",scheduleView,{passive:true});
const drafts={};
function draftKey(p){return state.current+":"+(p?.id||"new")}
function keepDraft(key,value){
  if(study) return;
  if(value) drafts[key]=value;
  else delete drafts[key];
  const tx=db.transaction("boards","readwrite");
  if(value)tx.objectStore("boards").put(value,"edit:"+key);
  else tx.objectStore("boards").delete("edit:"+key);
  tx.onabort=()=>error("Draft storage failed. Keep this page open and free up browser storage.");
}
function restoreView(){
  const v=loadLocal(storeKey);
  if(!v || v.id!==state.current) return render();
  restoring=true;
  tab=v.tab; f=v.f; q=v.q; $("#query").value=q;
  render();
  scrollTo(0,v.y);
  const route=v.route;
  if(route){
    const p=get(route.id);
    if(route.page==="Product details"&&p)detail(p);
    else if(route.page==="Review purchases"||route.page==="Confirm purchases"){
      const picks=savedPicks();
      const reviewSaved=()=>review("buy",[],picks);
      if(route.page==="Confirm purchases"&&picks.size)confirmBatch([...picks].map(get),reviewSaved);
      else reviewSaved();
    }
    else if(route.page==="Add product")edit();
    else if(route.page==="Edit product"&&p)edit(p);
    else (new Map([["Filters",filters],["Shopping boards",boards],["Shopping groups",manage],["Board options",menu]])).get(route.page)?.();
    if(sheet.open){
      sheet.scrollTop=v.top;
      if(p)origin={id:p.id,part:".item"};
      else if(route.page==="Add product")origin={selector:"footer button:nth-child(2)"};
      else if(route.page==="Filters")origin={selector:"#filters"};
      else origin={selector:"footer button:last-child"};
    }
  }
  restoring=false;
  if(!sheet.open && web.state?.omni) web.replaceState(null,"");
  snapshotView();
}
function focusKey(el){
  const row=el?.closest(".row[data-id]");
  if(row)return {id:row.dataset.id,part:el.closest(".tick")?".tick":".item"};
  if(el?.closest(".group .title"))return {selector:"#tabs .active"};
  if(el?.id) return {selector:"#"+CSS.escape(el.id)};
  if(el?.closest("footer"))return {selector:"footer button:nth-child("+([...$("footer").children].indexOf(el.closest("button"))+1)+")"};
  if(el?.closest("#tabs"))return {selector:"#tabs .active"};
  return {selector:"#groups"};
}
function focusOrigin(key){
  if(!key)return;
  const el=key.id?document.querySelector('main .row[data-id="'+CSS.escape(key.id)+'"] '+key.part):document.querySelector(key.selector);
  (el||$("#groups")).focus({preventScroll:true});
}
function startSheet(){
  const oldHead=panel.querySelector(".head");if(oldHead)sizes.unobserve(oldHead);
  delete panel.dataset.editor;panel.oninput=null;panel.onchange=null;
  if(closing){closing.cancel();closing=null;}
  sheet.getAnimations().forEach(a=>a.cancel());
  if(!sheet.open){
    origin=focusKey(document.activeElement);
    if(!web.state?.omni && !navigating)web.pushState({omni:true},"");
  }
}
function dismiss(){
  if(!sheet.open||closing)return;
  const action=currentBack || close;
  const nested=action!==close;
  if(nested){action();return}
  if(reduced()){action();return}
  const anim=sheet.animate([{transform:getComputedStyle(sheet).transform},{transform:departure()}],{duration:175,easing:"cubic-bezier(.4,0,.8,.4)",fill:"forwards"});
  closing=anim;
  anim.onfinish=()=>{if(closing===anim){closing=null;anim.cancel();action()}};
}
function departure(){
  return SIDE_DETAILS && sheet.classList.contains("details") && innerWidth>=1100?"translateX(110%)":innerWidth<700?"translateY(105%)":"translateY(36px)";
}
function finishSheet(){
  if(closing){closing.cancel();closing=null}
  if(!sheet.open)return;
  lastSheet=activeRoute;
  if(panel.querySelector(".head"))sizes.unobserve(panel.querySelector(".head"));
  sheet.close();
  panel.replaceChildren();
  focusOrigin(origin);
  if(web.state?.omni && !navigating)web.back();
  snapshotView();
}
window.addEventListener("popstate",e=>{
  if(sheet.open&&!e.state?.omni){
    reversing=true;
    navigating=true;
    (currentBack||close)();
    navigating=false;reversing=false;
    if(sheet.open)web.pushState({omni:true},"");
  } else if(!sheet.open&&e.state?.omni&&lastSheet){
    const p=get(lastSheet.id);
    if(lastSheet.page==="Product details"&&p)detail(p);
    else if(lastSheet.page==="Edit product"&&p)edit(p);
    else if(lastSheet.page==="Add product")edit();
    else menu();
  }
});
function configureSheet(title,back,wasOpen){
  currentBack=back;
  delete panel.dataset.editor;
  activeRoute={page:title,id:panel.querySelector(".studyProduct")?.dataset.id};
  sizes.observe(panel.querySelector(".head"));
  const stored=study||panel.querySelector("#name")?null:loadLocal(formKey());
  for(const el of panel.querySelectorAll("input,select,textarea")){
    el.name=el.id||el.name||"selection";
    el.autocomplete="off";
    if(el.type==="number")el.inputMode="decimal";
    if(el.id==="code"){el.inputMode="numeric";el.spellcheck=false}
    if(el.type==="url")el.spellcheck=false;
    if(el.type==="file")el.setAttribute("aria-label",el.id==="shot"?"Choose screenshot":"Choose photo");
    if(stored&&Object.hasOwn(stored,el.id)){
      if(el.type==="checkbox")el.checked=stored[el.id];else el.value=stored[el.id];
    }
  }
  const primary=panel.querySelector(".primary");
  if(primary&&panel.querySelector("input:not([type=file]),select")){
    primary.setAttribute("aria-keyshortcuts","Meta+Enter Control+Enter");
    const hint=document.createElement("kbd");
    hint.textContent=/Mac/.test(navigator.platform)?"⌘ Enter":"Ctrl Enter";
    primary.append(hint);
  }
  const heading=$("#dialogTitle");
  heading.tabIndex=-1;
  for(const region of panel.querySelectorAll("#fetching,#cammsg,#processing"))region.setAttribute("role","status");
  for(const button of panel.querySelectorAll("button.line"))if(button.querySelector("svg"))button.setAttribute("aria-current","true");
  const video=panel.querySelector("video");
  if(video)video.setAttribute("aria-label","Camera preview");
  const choices=panel.querySelectorAll(".choice input[data-pick]");
  for(const input of choices){
    const label=document.createElement("label");
    input.before(label);
    label.className="batchPick";
    const row=input.closest(".choice").querySelector(".row");
    label.append(input,row);
  }
  heading.focus({preventScroll:true});
  if(!reduced()){
    if(!wasOpen)sheet.animate([{transform:departure()},{transform:"none"}],{duration:240,easing:"cubic-bezier(.22,1,.36,1)"});
    else panel.animate([{opacity:.75,transform:"translateX("+(reversing?-18:18)+"px)"},{opacity:1,transform:"none"}],{duration:160,easing:"ease-out"});
  }
  scheduleView();
}
let reversing=false;
function goBack(){
  reversing=true;
  dismiss();
  reversing=false;
}
sheet.addEventListener("input",e=>{
  const el=e.target;
  clearIssue(el);
  if(el.matches("select")&&activeRoute.page==="Confirm purchases"){writeLocal(formKey(),{...loadLocal(formKey()),[el.id]:el.value});return}
  if(!["newBoard","newGroup","rename","fresh","gr","gift","none","brand","type"].includes(el.id)||panel.querySelector("#name"))return;
  const k=formKey();
  writeLocal(k,{...loadLocal(k),[el.id]:el.type==="checkbox"?el.checked:el.value});
});
function clearIssue(el){
  if(!el.hasAttribute("aria-invalid"))return;
  el.removeAttribute("aria-invalid");
  el.removeAttribute("aria-describedby");
  el.setCustomValidity?.("");
  document.getElementById(el.id+"Issue")?.remove();
}
function issue(el,msg){
  clearIssue(el);
  const line=document.createElement("span");
  line.className="fieldError";line.id=el.id+"Issue";line.setAttribute("role","alert");
  el.after(line);line.textContent=msg;
  el.setAttribute("aria-invalid","true");el.setAttribute("aria-describedby",line.id);
  if(el.closest("details"))el.closest("details").open=true;
  el.focus({preventScroll:true});el.scrollIntoView({block:"center"});
}
document.addEventListener("keydown",e=>{
  if(e.defaultPrevented||e.isComposing||e.target.closest("[data-note-tool]")||document.body.classList.contains("nt-select-mode"))return;
  if(e.key==="Escape"&&closing){e.preventDefault();return}
  if(e.key!=="Enter"||!sheet.open||!sheet.contains(e.target))return;
  if(e.target.matches("summary,button,a")&&!e.metaKey&&!e.ctrlKey)return;
  let action;
  if(e.metaKey||e.ctrlKey)action=panel.querySelector(".primary");
  else if(e.target.matches("input:not([type=checkbox],[type=file])")){
    if(e.target.id==="url")action=panel.querySelector(".pair button");
    else if(e.target.id==="rename")action=e.target.closest("label").nextElementSibling;
    else action=panel.querySelector(".primary");
  }
  if(action){e.preventDefault();action.click()}
});
let drag;
sheet.addEventListener("pointerdown",e=>{
  if(innerWidth>=700||!e.isPrimary||e.button||!e.target.closest(".head")||e.target.closest("button")||document.body.classList.contains("nt-select-mode"))return;
  drag={id:e.pointerId,y:e.clientY,at:performance.now()};
  if(sheet.hasPointerCapture(e.pointerId)||e.isTrusted)sheet.setPointerCapture(e.pointerId);
});
sheet.addEventListener("pointermove",e=>{
  if(drag?.id!==e.pointerId||reduced())return;
  sheet.style.transform="translateY("+Math.max(0,e.clientY-drag.y)+"px)";
});
function endDrag(e){
  if(drag?.id!==e.pointerId)return;
  const dy=e.clientY-drag.y,elapsed=performance.now()-drag.at;
  drag=null;
  if(e.type==="pointerup"&&(dy>85||(dy>36&&dy/elapsed>.55))) goBack();
  else if(!reduced())sheet.animate([{transform:sheet.style.transform||"none"},{transform:"none"}],{duration:180,easing:"ease-out"});
  sheet.style.transform="";
}
sheet.addEventListener("pointerup",endDrag);
sheet.addEventListener("pointercancel",endDrag);
