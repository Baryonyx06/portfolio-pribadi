const cfg = window.APP_CONFIG || {};
const hasConfig = cfg.SUPABASE_URL && !cfg.SUPABASE_URL.includes("YOUR-") &&
  cfg.SUPABASE_ANON_KEY && !cfg.SUPABASE_ANON_KEY.includes("YOUR_");
const supabaseClient = (hasConfig && window.supabase)
  ? window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY)
  : null;

const defaults = {
  name: "Nama Anda", role: "Creative Professional & Developer",
  bio: "Saya membuat pengalaman digital yang fungsional, sederhana, dan bermakna.",
  location: "Bandung, Indonesia", focus: "Digital & Kreatif",
  email: "hello@example.com", whatsapp: "62895428140194",
  availability: "TERBUKA UNTUK PELUANG BARU",
  intro: "Membangun ide menjadi sesuatu yang nyata melalui kreativitas, ketelitian, dan proses yang konsisten.",
  about: "Saya percaya hasil yang baik datang dari rasa ingin tahu, kemauan belajar, dan perhatian terhadap detail. Website ini menjadi tempat untuk mengenal saya dan melihat beberapa karya yang pernah saya kerjakan.",
  profile_image: "assets/profile-placeholder.svg"
};
function setText(id, value) { const el = document.getElementById(id); if (el) el.textContent = value || ""; }
function setImage(id, url) { const el = document.getElementById(id); if (el && url) el.src = url; }
function safeWhatsApp(number) {
  const cleanNumber = String(number || "").replace(/\D/g, "");
  return "https://wa.me/" + cleanNumber;
}
function renderProfile(data = {}) {
  const d = {...defaults, ...data};
  setText("brand-name", d.name.toUpperCase());
  setText("hero-name", d.name);
  setText("hero-role", d.role);
  setText("hero-bio", d.bio);
  setText("location", d.location.toUpperCase());
  setText("availability", d.availability);
  setText("portrait-name", d.name.toUpperCase());
  setText("intro-text", d.intro);
  setText("about-description", d.about);
  setText("about-location", d.location);
  setText("about-focus", d.focus);
  setText("about-email", d.email);
  setText("contact-name", d.name.toUpperCase());
  setText("footer-name", d.name.toUpperCase());
  setText("email-link", d.email);
  const email = document.getElementById("email-link");
  if (email) email.href = "mailto:" + d.email;
  const wa = document.getElementById("whatsapp-link");
  const number = d.whatsapp || cfg.WHATSAPP_NUMBER;
  if (wa) wa.href = safeWhatsApp(number);
  setImage("profile-image", d.profile_image);
}
function renderProjects(items) {
  const grid = document.getElementById("project-grid");
  if (!grid) return;
  if (!items || !items.length) {
    grid.innerHTML = '<div class="empty-state">Belum ada karya. Admin dapat menambahkan proyek melalui dashboard.</div>';
    return;
  }
  grid.innerHTML = items.map(item => `
    <article class="project-card">
      <img class="project-image" src="${escapeAttr(item.image_url || "assets/project-placeholder.svg")}" alt="${escapeAttr(item.title)}" loading="lazy">
      <div class="project-info">
        <small>${escapeHtml(item.category || "PROJECT")}</small>
        <h3>${escapeHtml(item.title)}</h3>
        <p>${escapeHtml(item.description || "")}</p>
      </div>
    </article>`).join("");
}
function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
function escapeAttr(value) { return escapeHtml(value); }

async function loadPublicContent() {
  if (!supabaseClient) { renderProfile(); renderProjects([]); return; }
  const [{data: settings}, {data: projects, error}] = await Promise.all([
    supabaseClient.from("site_content").select("content").eq("id", 1).maybeSingle(),
    supabaseClient.from("projects").select("id,title,category,description,image_url,created_at").order("created_at", {ascending:false})
  ]);
  renderProfile(settings?.content || {});
  if (error) console.error("Gagal memuat karya:", error.message);
  renderProjects(projects || []);
}
document.getElementById("year").textContent = new Date().getFullYear();
document.getElementById("menu-toggle").addEventListener("click", () => document.querySelector(".nav-links").classList.toggle("open"));
document.querySelectorAll(".nav-links a").forEach(a => a.addEventListener("click", () => document.querySelector(".nav-links").classList.remove("open")));
loadPublicContent();