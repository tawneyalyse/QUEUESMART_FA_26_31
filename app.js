"use strict";
const byId = id => document.getElementById(id);
function element(tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}
function feedback(text) { byId("feedback").textContent = text; }
async function api(path, options) {
  const response = await fetch(path, options);
  const data = await response.json();
  if (!response.ok) throw new Error(data.errors?.join(" ") || data.message || "Request failed.");
  return data;
}
function jsonRequest(method, body) {
  return {method, headers: {"Content-Type": "application/json"}, body: JSON.stringify(body)};
}
function tableRow(values) {
  const row = document.createElement("tr");
  values.forEach(value => row.append(element("td", value ?? "—")));
  return row;
}
function addLink(parent, label, href) {
  const link = element("a", label);
  link.href = href;
  parent.append(link);
}
async function renderStudent(user) {
  const email = encodeURIComponent(user.email);
  if (byId("queue-summary") && !byId("join-form")) {
    const response = await fetch("/api/queues/user/" + email);
    const data = await response.json();
    if (!response.ok && response.status !== 404) throw new Error(data.message);
    byId("queue-summary").textContent = data.entry
      ? `${data.service.name} · Position ${data.entry.position} · Estimated wait ${data.entry.estimatedWait} minutes`
      : "You are not currently in a queue.";
  }
  if (byId("services")) {
    const {services} = await api("/api/queues/services");
    byId("services").replaceChildren(...services.map(s => element("li", `${s.name} · ${s.estimatedWait} minutes to join`)));
  }
  if (byId("history-list")) {
    const {history} = await api("/api/history/" + email);
    byId("history-list").replaceChildren(...history.map(h => tableRow([new Date(h.joinedAt).toLocaleString(), h.serviceName, h.outcome])));
    byId("history-empty").textContent = history.length ? "" : "No visits yet.";
  }
  if (byId("notification-summary")) {
    const {notifications} = await api("/api/notifications/" + email);
    byId("notification-summary").textContent = notifications.filter(n => !n.read).length + " unread";
    const list = byId("notification-list") || byId("recent-notifications");
    const visible = byId("notification-list") ? notifications : notifications.slice(0, 3);
    list.replaceChildren(...visible.map(n => element("li", (n.read ? "" : "Unread · ") + n.message)));
  }
}
async function startPage() {
  const form = byId("auth-form");
  if (form) {
    form.addEventListener("submit", async event => {
      event.preventDefault();
      const register = !!byId("fullName");
      try {
        const data = await api(register ? "/api/register" : "/api/login", jsonRequest("POST", Object.fromEntries(new FormData(form))));
        location.href = register ? "index.html" : data.role === "Administrator" ? "admin_dashboard.html" : "user_dashboard.html";
      } catch (error) { feedback(error.message); }
    });
    return;
  }
  const {user} = await api("/api/session");
  if (!user) { location.replace("index.html"); return; }
  const admin = user.role === "Administrator";
  if (document.body.dataset.admin && !admin) { location.replace("user_dashboard.html"); return; }
  const nav = byId("navigation");
  const pages = admin ? [["Dashboard","admin_dashboard"],["Services","service_management"],["Queues","queue_management"],
    ["Queue status","admin_queue_status"],["Reports","reports"]] :
    [["Dashboard","user_dashboard"],["Join queue","join_queue"],["Queue status","queue_status"],["History","history"],["Notifications","notifications"]];
  pages.forEach(([label, path]) => addLink(nav, label, path + ".html"));
  const logout = element("button","Log out");
  logout.onclick = async () => {
    try { await api("/api/logout",{method:"POST"}); location.replace("index.html"); }
    catch (error) { feedback(error.message); }
  };
  nav.append(logout);
  if (byId("mark-read")) byId("mark-read").onclick = async () => {
    try { await api("/api/notifications/user/" + encodeURIComponent(user.email) + "/read-all",{method:"PATCH"}); await renderStudent(user); }
    catch (error) { feedback(error.message); }
  };
  await renderStudent(user);
}
startPage().catch(error => feedback(error.message));
