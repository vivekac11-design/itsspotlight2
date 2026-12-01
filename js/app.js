// ITSSPOTLIGHT Synchronized 5-Panel Engine
// Connect API_BASE to your deployed backend (/api/v1) for live PostgreSQL persistence
const API_BASE = ""; // e.g., "https://api.itsspotlight.com/api/v1"

const FRAMES = [
  { id: "front", label: "1. Front-Facing Frame", bg: "linear-gradient(135deg,#18181b,#27272a)", border: "8px solid #0b0b0b" },
  { id: "billboard", label: "2. Outdoor Billboard", bg: "linear-gradient(180deg,#38bdf8 0%,#0f172a 75%)", border: "6px solid #ea4d24" },
  { id: "street", label: "3. Street-Level View", bg: "linear-gradient(135deg,#334155,#0f172a)", border: "6px solid #e4e4e7" },
  { id: "day", label: "4. Daytime Ambient", bg: "linear-gradient(135deg,#f8fafc,#cbd5e1)", border: "6px solid #0b0b0b", darkText: true },
  { id: "night", label: "5. Night Illuminated", bg: "radial-gradient(circle,#ea4d24 0%,#09090b 75%)", border: "6px solid #ea4d24" },
  { id: "angled", label: "6. Traffic Perspective", bg: "linear-gradient(120deg,#1e293b,#0b0b0b)", border: "6px solid #52525b" },
  { id: "digital", label: "7. Digital LED Glow", bg: "linear-gradient(135deg,#0b0b0b,#ea4d24)", border: "6px solid #ffffff" },
  { id: "venue", label: "8. Location Site Mockup", bg: "linear-gradient(135deg,#27272a,#111111)", border: "6px solid #ea4d24" }
];

const state = {
  inventory: [],
  selectedMediaId: "INV-CINEPOLIS-01",
  selectedFrameId: "front",
  uploadedImageUrl: "",
  uploadedFileName: "",
  adminUnlocked: false,
  creatives: [],
  orders: [],
  aiLogs: [
    { type: "POLICY_GUARD", msg: "AI Agent active in advisory-only mode. Admin approval mandatory for all creatives." }
  ]
};

async function boot() {
  try {
    const r = await fetch(API_BASE ? `${API_BASE}/inventory/public` : "data/inventory.json");
    const json = await r.json();
    state.inventory = Array.isArray(json) ? json : (json.items || []);
  } catch {
    state.inventory = [
      { id: "INV-CINEPOLIS-01", vendor: "Cinepolis Network", name: "Cinepolis — Cinema Lobby Screens (63 Cities Pan-India)", mediaType: "Cinema Lobby", city: "Pan-India (63 Cities)", specs: "1080x1920 px · JPG/PNG/PDF", total: 10, available: 7, reserved: 1, booked: 2, rate: 599, unit: "slot", status: "AVAILABLE" },
      { id: "INV-CP67-INDOOR", vendor: "CP67 Mall Mohali", name: "CP67 Mall Mohali — Indoor Screens", mediaType: "Mall Indoor", city: "Mohali", specs: "1920x1080 px · JPG/PNG/PDF", total: 6, available: 4, reserved: 1, booked: 1, rate: 0, unit: "week", status: "AVAILABLE" },
      { id: "INV-CP67-FACADE", vendor: "CP67 Mall Mohali", name: "CP67 Mall Mohali — Exterior LED Facade", mediaType: "Mall Facade", city: "Mohali", specs: "Large Format LED · JPG/PNG/PDF", total: 4, available: 3, reserved: 0, booked: 1, rate: 0, unit: "week", status: "AVAILABLE" },
      { id: "INV-HALDIRAM-NORTH", vendor: "Haldiram North India", name: "Haldiram — North India Outlets", mediaType: "In-Outlet / Restaurant", city: "North India", specs: "1920x1080 px · JPG/PNG/PDF", total: 12, available: 9, reserved: 1, booked: 2, rate: 0, unit: "week", status: "AVAILABLE" },
      { id: "INV-MANNAT-ROUTE", vendor: "Mannat Group", name: "Mannat Group — Delhi -> Katra Corridor", mediaType: "Highway Corridor", city: "Delhi -> Katra Route", specs: "1920x1080 px · JPG/PNG/PDF", total: 8, available: 6, reserved: 0, booked: 2, rate: 0, unit: "week", status: "AVAILABLE" }
    ];
  }
  renderAll();
}

function switchPanel(panelId) {
  document.querySelectorAll(".panel-view").forEach(p => p.classList.remove("active"));
  document.querySelectorAll(".panel-tab").forEach(t => t.classList.remove("active"));
  document.getElementById(panelId)?.classList.add("active");
  document.querySelector(`[data-panel="${panelId}"]`)?.classList.add("active");
}

function selectMedia(id) {
  state.selectedMediaId = id;
  renderAll();
  document.getElementById("creative-studio")?.scrollIntoView({ behavior: "smooth" });
}

function selectFrame(id) {
  state.selectedFrameId = id;
  renderFrames();
  renderLiveStage();
}

function handleCreativeFile(e) {
  const file = e.target.files[0];
  if (!file) return;
  if (!["image/jpeg", "image/png", "application/pdf"].includes(file.type)) {
    alert("Unsupported format. Please upload JPG, PNG, or PDF.");
    return;
  }
  state.uploadedFileName = file.name;
  state.uploadedImageUrl = file.type === "application/pdf" ? "" : URL.createObjectURL(file);
  renderLiveStage();
}

function submitCreativeForApproval() {
  const media = state.inventory.find(i => i.id === state.selectedMediaId);
  const frame = FRAMES.find(f => f.id === state.selectedFrameId);
  const campaign = document.getElementById("campaign-title")?.value.trim() || "Brand Campaign";
  const email = document.getElementById("cust-email")?.value.trim() || "client@example.com";
  const phone = document.getElementById("cust-phone")?.value.trim() || "+91 9899231616";
  if (!state.uploadedFileName) {
    alert("Please upload a creative file (JPG, PNG, or PDF) first.");
    return;
  }
  const submission = {
    id: "CR-" + Math.floor(1000 + Math.random() * 9000),
    mediaId: media.id,
    mediaName: media.name,
    frameLabel: frame.label,
    fileName: state.uploadedFileName,
    imageUrl: state.uploadedImageUrl,
    campaign, email, phone,
    status: "PENDING_APPROVAL",
    adminNote: "Awaiting mandatory Super Admin review.",
    paid: false
  };
  state.creatives.unshift(submission);
  state.aiLogs.unshift({ type: "CREATIVE_SCREEN", msg: `Preliminary check queued for ${submission.id} (${submission.fileName}). Final decision locked to Super Admin.` });
  alert("Your creative has been submitted for review. It will not be published or sent for production until it has been approved by our administration team.");
  renderAll();
}

function adminDecide(creativeId, decision) {
  const c = state.creatives.find(x => x.id === creativeId);
  if (!c) return;
  const note = prompt(`Enter customer-facing note for ${decision}:`, decision === "APPROVED" ? "Approved for display. Proceed to checkout." : "Changes requested.");
  c.status = decision;
  c.adminNote = note || decision;
  renderAll();
}

function completePayment(creativeId) {
  const c = state.creatives.find(x => x.id === creativeId);
  if (!c || c.status !== "APPROVED") return alert("Payment locked until Super Admin approves the creative.");
  const inv = state.inventory.find(i => i.id === c.mediaId);
  if (!inv || inv.available < 1) return alert("Out of stock — double-booking prevented.");
  inv.available -= 1;
  inv.booked += 1;
  c.paid = true;
  state.orders.unshift({
    orderRef: "ISP-2026-" + Math.floor(100000 + Math.random() * 900000),
    creativeId: c.id,
    mediaName: inv.name,
    email: c.email,
    phone: c.phone,
    emailStatus: "Confirmed & Sent",
    whatsappStatus: "Confirmed & Sent"
  });
  renderAll();
}

function renderInventoryCards() {
  const el = document.getElementById("public-inventory-grid");
  if (!el) return;
  el.innerHTML = state.inventory.map(i => `
    <article class="card" style="${i.id === state.selectedMediaId ? 'border:2px solid var(--brand-secondary);' : ''}">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <span class="badge badge-orange">${i.mediaType}</span>
        <span class="badge badge-green">${i.available} Available</span>
      </div>
      <h3 style="margin:0.4rem 0;">${i.name}</h3>
      <p style="font-size:0.85rem;color:var(--text-muted);margin:0;">${i.city} · ${i.specs}</p>
      <div style="margin-top:0.75rem;display:flex;justify-content:space-between;align-items:center;">
        <strong>${i.rate > 0 ? '₹' + i.rate + ' / ' + i.unit + ' + GST' : 'Custom Quote'}</strong>
        <button class="btn btn-primary btn-sm" onclick="selectMedia('${i.id}')">${i.id === state.selectedMediaId ? 'Selected' : 'Select Media'}</button>
      </div>
    </article>
  `).join("");
}

function renderFrames() {
  const el = document.getElementById("frame-selector-grid");
  if (!el) return;
  el.innerHTML = FRAMES.map(f => `
    <button type="button" class="frame-option ${f.id === state.selectedFrameId ? 'selected' : ''}" onclick="selectFrame('${f.id}')">
      <div class="frame-thumb" style="background:${f.bg};border:${f.border};${f.darkText ? 'color:#111;' : ''}">${f.label}</div>
      <div style="font-size:0.78rem;font-weight:700;">${f.label}</div>
    </button>
  `).join("");
}

function renderLiveStage() {
  const el = document.getElementById("live-preview-stage");
  if (!el) return;
  const media = state.inventory.find(i => i.id === state.selectedMediaId);
  const frame = FRAMES.find(f => f.id === state.selectedFrameId);
  el.style.background = frame.bg;
  el.style.border = frame.border;
  el.style.color = frame.darkText ? "#111" : "#fff";
  el.innerHTML = `
    <span class="badge" style="margin-bottom:0.6rem;color:#111;">${media ? media.name : ''} — ${frame.label}</span>
    ${state.uploadedImageUrl
      ? `<img src="${state.uploadedImageUrl}" alt="Live creative preview" />`
      : `<div style="padding:1.5rem;border:1px dashed rgba(255,255,255,0.45);border-radius:8px;font-size:0.88rem;">${state.uploadedFileName ? 'PDF Ready: ' + state.uploadedFileName : 'Select a frame above & upload your JPG / PNG / PDF to preview live'}</div>`
    }
  `;
}

function renderCustomerTracker() {
  const el = document.getElementById("customer-tracker");
  if (!el) return;
  if (!state.creatives.length) {
    el.innerHTML = `<p style="color:var(--text-muted);font-size:0.88rem;">No creatives submitted yet. Upload and submit above to start approval.</p>`;
    return;
  }
  el.innerHTML = state.creatives.map(c => `
    <div class="card" style="margin-bottom:0.75rem;">
      <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:0.5rem;">
        <strong>${c.id} — ${c.campaign} (${c.mediaName})</strong>
        <span class="badge ${c.status === 'APPROVED' ? 'badge-green' : c.status === 'REJECTED' ? 'badge-red' : 'badge-amber'}">${c.status}</span>
      </div>
      <p style="font-size:0.84rem;color:var(--text-muted);margin:0.4rem 0;">Frame: ${c.frameLabel} · File: ${c.fileName} · Admin Note: ${c.adminNote}</p>
      ${c.status === "APPROVED" && !c.paid ? `<button class="btn btn-accent btn-sm" onclick="completePayment('${c.id}')">Proceed to Checkout &amp; Pay (Syncs Inventory)</button>` : ""}
      ${c.paid ? `<span class="badge badge-green">Paid &amp; Confirmed — Email + WhatsApp Sent</span>` : ""}
    </div>
  `).join("");
}

function renderAdmin() {
  const lockBox = document.getElementById("admin-lock");
  const contentBox = document.getElementById("admin-content");
  if (!lockBox || !contentBox) return;
  lockBox.style.display = state.adminUnlocked ? "none" : "block";
  contentBox.style.display = state.adminUnlocked ? "block" : "none";
  const q = document.getElementById("admin-creative-queue");
  if (!q) return;
  q.innerHTML = state.creatives.length ? state.creatives.map(c => `
    <tr>
      <td><strong>${c.id}</strong><br><small>${c.fileName}</small></td>
      <td>${c.mediaName}<br><small>${c.frameLabel}</small></td>
      <td><span class="badge">${c.status}</span></td>
      <td>
        <button class="btn btn-primary btn-sm" onclick="adminDecide('${c.id}','APPROVED')">Approve</button>
        <button class="btn btn-accent btn-sm" onclick="adminDecide('${c.id}','REJECTED')">Disapprove</button>
      </td>
    </tr>
  `).join("") : `<tr><td colspan="4">No creatives in moderation queue.</td></tr>`;
}

function renderVendorAndEngine() {
  const vEl = document.getElementById("vendor-table-body");
  if (vEl) {
    vEl.innerHTML = state.inventory.map(i => `<tr><td>${i.id}</td><td>${i.vendor}</td><td>${i.name}</td><td>${i.available}/${i.total}</td><td><span class="badge badge-green">${i.status}</span></td></tr>`).join("");
  }
  const eEl = document.getElementById("engine-table-body");
  if (eEl) {
    eEl.innerHTML = state.inventory.map(i => `<tr><td>${i.id}</td><td>${i.name}</td><td>${i.total}</td><td style="color:var(--success);font-weight:700;">${i.available}</td><td>${i.reserved}</td><td style="color:var(--brand-secondary);font-weight:700;">${i.booked}</td></tr>`).join("");
  }
  const aiEl = document.getElementById("ai-log-list");
  if (aiEl) {
    aiEl.innerHTML = state.aiLogs.map(l => `<div class="card" style="margin-bottom:0.5rem;"><span class="badge badge-orange">${l.type}</span><p style="margin:0.35rem 0 0;font-size:0.86rem;">${l.msg}</p></div>`).join("");
  }
}

function runAiScan() {
  const low = state.inventory.filter(i => i.available <= 3);
  state.aiLogs.unshift({ type: "INVENTORY_SCAN", msg: `Scan complete: ${low.length} inventory item(s) flagged with low availability (<=3). No direct mutations executed.` });
  renderVendorAndEngine();
}

function renderAll() {
  renderInventoryCards();
  renderFrames();
  renderLiveStage();
  renderCustomerTracker();
  renderAdmin();
  renderVendorAndEngine();
}

document.addEventListener("DOMContentLoaded", boot);
