"use strict";
const form = byId("service-form");
let editing = null;
function editService(service) {
  editing = service?.id ?? null;
  form.reset();
  if (service) {
    for (const field of ["serviceName","description","duration","priority"]) form.elements[field].value = service[field];
  }
  byId("save-service").textContent = editing ? "Save changes" : "Create service";
  byId("form-heading").textContent = editing ? "Edit service" : "Create a service";
  byId("cancel-edit").hidden = !editing;
}
async function renderAdmin() {
  if (form) {
    const services = await api("/api/services");
    byId("service-list").replaceChildren(...services.map(service => {
      const row = tableRow([service.serviceName,service.description,service.duration,service.priority]);
      const cell = document.createElement("td");
      const edit = element("button","Edit " + service.serviceName);
      edit.onclick = () => editService(service);
      cell.append(edit);
      row.append(cell);
      return row;
    }));
    byId("empty-services").hidden = services.length > 0;
  }
  if (byId("admin-summary") || byId("admin-status")) {
    const {services} = await api("/api/queues/services");
    if (byId("admin-summary")) byId("admin-summary").textContent =
      `${services.length} services · ${services.reduce((n,s) => n+s.waiting,0)} students waiting`;
    if (byId("admin-status")) byId("admin-status").replaceChildren(...services.map(s =>
      tableRow([s.name,s.waiting,s.estimatedWait + " min",s.waiting ? "Waiting" : "Empty"])));
  }
  if (byId("report-list")) {
    const report = await api("/api/reports");
    byId("report-summary").textContent = `${report.visits} visits · ${report.customersServed} distinct customers served · ${report.visitsServed} visits served · Average wait: ${report.averageWait == null ? "No completed waits" : report.averageWait + " min"}`;
    byId("report-list").replaceChildren(...report.rows.map(r =>
      tableRow([r.email,r.service,r.joined && new Date(r.joined).toLocaleString(),r.outcome,r.wait == null ? null : Number(r.wait).toFixed(2)])));
  }
}
if (form) {
  byId("cancel-edit").onclick = () => editService(null);
  form.onsubmit = async event => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    data.duration = Number(data.duration);
    try {
      await api(editing ? "/api/services/" + editing : "/api/services",jsonRequest(editing ? "PUT" : "POST",data));
      editService(null);
      await renderAdmin();
      feedback("Service saved.");
    } catch (error) { feedback(error.message); }
  };
}
api("/api/admin").then(renderAdmin).catch(error => feedback(error.message));
