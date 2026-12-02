"use strict";

const $ = (id) => document.getElementById(id);
const textFields = ["name", "role", "idNumber", "cardType", "org", "dept", "blood", "dob", "validUntil", "phone", "email", "address"];
const cards = [$("cardFront"), $("cardBack")];

/* ---------- Helpers ---------- */
function formatDate(value) {
  if (!value) return "";
  const date = new Date(value + "T00:00:00");
  return date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

function initials(text, max = 2) {
  return text.trim().split(/\s+/).filter(Boolean).slice(0, max)
    .map((word) => word[0].toUpperCase()).join("") || "?";
}

/* ---------- Live preview ---------- */
function render() {
  document.querySelectorAll("[data-bind]").forEach((el) => {
    const key = el.dataset.bind;
    let value = $(key).value.trim();
    if (key === "dob" || key === "validUntil") value = formatDate(value);
    el.textContent = value || el.dataset.fallback || "-";
  });

  $("pvInitials").textContent = initials($("name").value);
  $("pvLogo").textContent = initials($("org").value);
  $("pvLogoBack").textContent = initials($("org").value);

  const theme = document.querySelector('input[name="theme"]:checked').value;
  cards.forEach((card) => (card.dataset.theme = theme));

  queueQr();
}

/* ---------- QR code (back of the card) ---------- */
let qrTimer;
function queueQr() {
  clearTimeout(qrTimer);
  qrTimer = setTimeout(drawQr, 250);
}

function drawQr() {
  const box = $("qr");
  box.innerHTML = "";
  if (typeof QRCode === "undefined") { box.hidden = true; return; }
  box.hidden = false;
  const text = [
    "ID: " + $("idNumber").value,
    "Name: " + $("name").value,
    "Org: " + $("org").value,
    "Valid until: " + $("validUntil").value,
  ].join("\n");
  new QRCode(box, { text, width: 96, height: 96, colorDark: "#1b2a41", colorLight: "#ffffff" });
}

/* ---------- Photo upload ---------- */
$("photo").addEventListener("change", (event) => {
  const file = event.target.files[0];
  if (!file) return;
  if (!file.type.startsWith("image/")) { alert("Please choose an image file."); return; }
  if (file.size > 5 * 1024 * 1024) { alert("Image is too large. Please use a photo under 5 MB."); return; }

  const reader = new FileReader();
  reader.onload = () => {
    $("pvPhoto").src = reader.result;
    $("pvPhoto").hidden = false;
    $("pvInitials").hidden = true;
  };
  reader.readAsDataURL(file);
});

/* ---------- Download as PNG ---------- */
async function download(card, side, button) {
  if (typeof html2canvas === "undefined") {
    alert("The download library could not load. Check your internet connection and reload the page.");
    return;
  }
  const label = button.textContent;
  button.disabled = true;
  button.textContent = "Preparing...";
  try {
    const canvas = await html2canvas(card, { scale: 3, backgroundColor: null, useCORS: true });
    const slug = $("name").value.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "id-card";
    const link = document.createElement("a");
    link.download = `${slug}-${side}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  } catch (error) {
    console.error(error);
    alert("Could not create the image. Please try again.");
  } finally {
    button.disabled = false;
    button.textContent = label;
  }
}

$("dlFront").addEventListener("click", (e) => download($("cardFront"), "front", e.currentTarget));
$("dlBack").addEventListener("click", (e) => download($("cardBack"), "back", e.currentTarget));
$("printBtn").addEventListener("click", () => window.print());

/* ---------- Clear all ---------- */
$("clearBtn").addEventListener("click", () => {
  textFields.forEach((key) => { $(key).value = key === "cardType" ? "Employee" : ""; });
  $("photo").value = "";
  $("pvPhoto").hidden = true;
  $("pvPhoto").removeAttribute("src");
  $("pvInitials").hidden = false;
  render();
  $("name").focus();
});

/* ---------- Wire up ---------- */
$("cardForm").addEventListener("input", render);
$("cardForm").addEventListener("change", render);
$("cardForm").addEventListener("submit", (e) => e.preventDefault());
render();