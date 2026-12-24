(() => {
  "use strict";
  const STORAGE_KEY = "creator_customer_requests_v1";
  const form = document.getElementById("requestForm");
  const message = document.getElementById("formMessage");
  const serviceSelect = document.getElementById("serviceSelect");
  const problem = document.getElementById("problem");
  const modal = document.getElementById("adminModal");
  const requestList = document.getElementById("requestList");
  const toast = document.getElementById("toast");
  let toastTimer;

  document.getElementById("year").textContent = new Date().getFullYear();
  document.getElementById("charCount").textContent = problem.value.length;

  function getRequests() {
    try {
      const data = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      return Array.isArray(data) ? data : [];
    } catch {
      return [];
    }
  }
  function saveRequests(requests) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(requests));
  }
  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, ch => ({
      "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
    })[ch]);
  }
  function showToast(text) {
    toast.textContent = text;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
  }
  function showFormMessage(text, kind) {
    message.textContent = text;
    message.className = `form-message show ${kind}`;
  }

  document.querySelectorAll(".choose-service").forEach(button => {
    button.addEventListener("click", () => {
      serviceSelect.value = button.dataset.service;
      document.getElementById("request").scrollIntoView({ behavior: "smooth" });
      document.getElementById("customerName").focus({ preventScroll: true });
      showToast("Service selected. Complete the request form below.");
    });
  });

  problem.addEventListener("input", () => {
    document.getElementById("charCount").textContent = problem.value.length;
  });

  form.addEventListener("submit", event => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    if (!document.getElementById("consent").checked) {
      showFormMessage("Please agree to the enquiry-data notice before saving.", "error");
      return;
    }
    const data = new FormData(form);
    const request = {
      id: (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`),
      name: String(data.get("name") || "").trim(),
      contact: String(data.get("contact") || "").trim(),
      city: String(data.get("city") || "").trim(),
      service: String(data.get("service") || "").trim(),
      problem: String(data.get("problem") || "").trim(),
      budget: String(data.get("budget") || ""),
      deadline: String(data.get("deadline") || ""),
      status: "New",
      createdAt: new Date().toISOString()
    };
    if (!request.name || !request.contact || !request.service || !request.problem) {
      showFormMessage("Please complete all required fields.", "error");
      return;
    }
    try {
      const requests = getRequests();
      requests.unshift(request);
      saveRequests(requests);
      form.reset();
      document.getElementById("charCount").textContent = "0";
      showFormMessage("Request saved on this device. The website has not sent it to anyone. Open “My requests” to review or export it.", "success");
      showToast("Request saved locally.");
    } catch {
      showFormMessage("The browser could not save this request. Check browser storage settings or export nothing and try again.", "error");
    }
  });

  document.getElementById("menuToggle").addEventListener("click", () => {
    document.getElementById("mainNav").classList.toggle("open");
  });
  document.querySelectorAll("#mainNav a").forEach(link => link.addEventListener("click", () => {
    document.getElementById("mainNav").classList.remove("open");
  }));

  function renderRequests() {
    const query = document.getElementById("requestSearch").value.trim().toLowerCase();
    const requests = getRequests().filter(r =>
      [r.name, r.contact, r.service, r.problem, r.status].some(v => String(v || "").toLowerCase().includes(query))
    );
    requestList.innerHTML = "";
    if (!requests.length) {
      requestList.innerHTML = `<div class="empty-state">${query ? "No matching requests found." : "No requests saved yet. New customer enquiries will appear here."}</div>`;
    } else {
      requests.forEach(r => {
        const article = document.createElement("article");
        article.className = "request-item";
        article.innerHTML = `
          <div class="request-item-top"><div><h3>${escapeHtml(r.name)} · ${escapeHtml(r.service)}</h3>
          <div class="request-meta">${escapeHtml(r.contact)}${r.city ? " · " + escapeHtml(r.city) : ""} · ${escapeHtml(new Date(r.createdAt).toLocaleString())}</div></div>
          <span class="status-pill">${escapeHtml(r.status || "New")}</span></div>
          <p class="request-problem">${escapeHtml(r.problem)}</p>
          <div class="request-meta">Budget: ${escapeHtml(r.budget || "Not specified")}${r.deadline ? " · Needed by: " + escapeHtml(r.deadline) : ""}</div>
          <div class="request-controls"><label>Status <select data-status-id="${escapeHtml(r.id)}"><option ${r.status==="New"?"selected":""}>New</option><option ${r.status==="Contacted"?"selected":""}>Contacted</option><option ${r.status==="In progress"?"selected":""}>In progress</option><option ${r.status==="Completed"?"selected":""}>Completed</option><option ${r.status==="Cancelled"?"selected":""}>Cancelled</option></select></label><button type="button" data-delete-id="${escapeHtml(r.id)}">Delete request</button></div>`;
        requestList.appendChild(article);
      });
    }
    document.getElementById("requestCount").textContent = `${getRequests().length} total request${getRequests().length === 1 ? "" : "s"}`;
  }

  document.getElementById("adminOpen").addEventListener("click", () => {
    modal.hidden = false;
    renderRequests();
    document.getElementById("requestSearch").focus();
    document.getElementById("mainNav").classList.remove("open");
  });
  function closeModal() { modal.hidden = true; }
  document.getElementById("adminClose").addEventListener("click", closeModal);
  modal.addEventListener("click", event => { if (event.target === modal) closeModal(); });
  document.addEventListener("keydown", event => { if (event.key === "Escape") closeModal(); });
  document.getElementById("requestSearch").addEventListener("input", renderRequests);

  requestList.addEventListener("change", event => {
    const id = event.target.dataset.statusId;
    if (!id) return;
    const requests = getRequests();
    const item = requests.find(r => r.id === id);
    if (item) {
      item.status = event.target.value;
      saveRequests(requests);
      renderRequests();
      showToast("Request status updated.");
    }
  });
  requestList.addEventListener("click", event => {
    const id = event.target.dataset.deleteId;
    if (!id) return;
    if (!confirm("Delete this request from this browser? This cannot be undone.")) return;
    saveRequests(getRequests().filter(r => r.id !== id));
    renderRequests();
    showToast("Request deleted.");
  });

  document.getElementById("clearRequests").addEventListener("click", () => {
    if (!getRequests().length) { showToast("There are no requests to delete."); return; }
    if (!confirm("Delete ALL locally saved customer requests from this browser? Export a CSV first if you need a copy.")) return;
    localStorage.removeItem(STORAGE_KEY);
    renderRequests();
    showToast("All local requests deleted.");
  });

  document.getElementById("exportCsv").addEventListener("click", () => {
    const requests = getRequests();
    if (!requests.length) { showToast("No requests to export yet."); return; }
    const headers = ["Name","Contact","City","Service","Problem","Budget","Deadline","Status","Created"];
    const keys = ["name","contact","city","service","problem","budget","deadline","status","createdAt"];
    const csvCell = value => `"${String(value ?? "").replace(/"/g, '""')}"`;
    const csv = [headers, ...requests.map(r => keys.map(k => r[k] || ""))]
      .map(row => row.map(csvCell).join(",")).join("\r\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "creator-customer-requests.csv";
    document.body.appendChild(a); a.click(); a.remove();
    URL.revokeObjectURL(url);
    showToast("CSV export started.");
  });
})();