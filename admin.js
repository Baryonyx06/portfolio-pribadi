const cfg = window.APP_CONFIG || {};
const ready = cfg.SUPABASE_URL && !cfg.SUPABASE_URL.includes("YOUR-") &&
  cfg.SUPABASE_ANON_KEY && !cfg.SUPABASE_ANON_KEY.includes("YOUR_");
const db = ready ? window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY) : null;
const $ = id => document.getElementById(id);
const loginPanel = $("login-panel"), dashboard = $("dashboard");
function message(id, text) { $(id).textContent = text || ""; }
function esc(s) { return String(s ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
function formObject(form) { return Object.fromEntries(new FormData(form).entries()); }
async function isAdmin(user) {
  if (!user || !db) return false;

  const { data, error } = await db.rpc("is_portfolio_admin");

  if (error) {
    console.error("Pemeriksaan admin gagal:", error);
    message("login-message", "Gagal memeriksa hak admin: " + error.message);
    return false;
  }

  return data === true;
}
async function showSession() {
  if (!db) { message("login-message","Konfigurasi Supabase belum diisi. Ikuti README.md."); return; }
  const {data:{session}} = await db.auth.getSession();
  if (!session) { loginPanel.hidden=false; dashboard.hidden=true; return; }
  const allowed = await isAdmin(session.user);
  if (!allowed) {
    await db.auth.signOut();
    loginPanel.hidden=false; dashboard.hidden=true;
    message("login-message","Akun ini belum diberi hak admin. Tambahkan user ID ke tabel admin_users melalui SQL Editor.");
    return;
  }
  loginPanel.hidden=true; dashboard.hidden=false;
  $("signed-in").textContent = session.user.email;
  await Promise.all([loadProfile(),loadAdminProjects()]);
}
$("login-form").addEventListener("submit",async e=>{
  e.preventDefault(); message("login-message","Memeriksa akun...");
  if (!db) return message("login-message","Konfigurasi Supabase belum diisi.");
  const {error} = await db.auth.signInWithPassword({email:$("email").value,password:$("password").value});
  if (error) return message("login-message",error.message);
  await showSession();
});
$("logout").addEventListener("click",async()=>{await db.auth.signOut();await showSession();});
async function loadProfile() {
  const {data,error}=await db.from("site_content").select("content").eq("id",1).maybeSingle();
  if(error){message("dashboard-message",error.message);return;}
  const d=data?.content||{};
  const preview = $("profile-preview");
if (preview) {
  preview.src = d.profile_image || "assets/profile-placeholder.svg";
}
const profileFileInput = document.querySelector(
  '#profile-form input[name="profile_image_file"]'
);

if (profileFileInput) {
  profileFileInput.addEventListener("change", () => {
    const file = profileFileInput.files[0];
    if (!file) return;

    const preview = $("profile-preview");
    if (preview) {
      preview.src = URL.createObjectURL(file);
    }
  });
}
  const form=$("profile-form");
  Object.keys(d).forEach(k=>{if(form.elements[k])form.elements[k].value=d[k]??"";});
}
$("profile-form").addEventListener("submit", async e => {
  e.preventDefault();

  const form = e.currentTarget;
  const d = formObject(form);
  delete d.profile_image_file;

  const file = form.elements.profile_image_file.files[0];

  if (file) {
    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(file.type)) {
      return message("dashboard-message", "Format foto harus JPG, PNG, atau WebP.");
    }

    if (file.size > 2 * 1024 * 1024) {
      return message("dashboard-message", "Ukuran foto maksimal 2 MB.");
    }

    const ext = file.type.split("/")[1].replace("jpeg", "jpg");
    const path = `profile/${crypto.randomUUID()}.${ext}`;

    const { error: uploadError } = await db.storage
      .from("portfolio-images")
      .upload(path, file, {
        upsert: true,
        contentType: file.type
      });

    if (uploadError) {
      return message("dashboard-message", "Upload gagal: " + uploadError.message);
    }

    const { data: publicData } = db.storage
      .from("portfolio-images")
      .getPublicUrl(path);

    d.profile_image = publicData.publicUrl;
  }

  const { error } = await db
    .from("site_content")
    .upsert({ id: 1, content: d });

  if (error) {
    return message("dashboard-message", "Gagal menyimpan profil: " + error.message);
  }

  const preview = $("profile-preview");
  if (preview) {
    preview.src = d.profile_image || "assets/profile-placeholder.svg";
  }

  message("dashboard-message", "Profil dan foto berhasil disimpan.");
});
$("project-form").addEventListener("submit",async e=>{
  e.preventDefault();const form=e.currentTarget;const d=formObject(form);
  let imageUrl=d.image_url.trim();
  const file=form.elements.image_file.files[0];
  if(file){
    if(file.size>2*1024*1024)return message("dashboard-message","Ukuran gambar melebihi 2 MB.");
    const ext=(file.name.split(".").pop()||"jpg").toLowerCase().replace(/[^a-z0-9]/g,"");
    const path=`${crypto.randomUUID()}.${ext}`;
    const {error:uploadError}=await db.storage.from("portfolio-images").upload(path,file,{upsert:false,contentType:file.type});
    if(uploadError)return message("dashboard-message","Upload gagal: "+uploadError.message);
    const {data}=db.storage.from("portfolio-images").getPublicUrl(path);imageUrl=data.publicUrl;
  }
  const {error}=await db.from("projects").insert({title:d.title,category:d.category,description:d.description,image_url:imageUrl});
  if(error)return message("dashboard-message",error.message);
  form.reset();message("dashboard-message","Karya berhasil ditambahkan.");await loadAdminProjects();
});
async function loadAdminProjects(){
  const {data,error}=await db.from("projects").select("id,title,category,image_url").order("created_at",{ascending:false});
  const el=$("admin-projects");
  if(error){el.textContent=error.message;return;}
  if(!data?.length){el.innerHTML='<p class="empty">Belum ada karya.</p>';return;}
  el.innerHTML=data.map(p=>`<div class="admin-project"><img src="${esc(p.image_url||"assets/project-placeholder.svg")}" alt=""><div><b>${esc(p.title)}</b><small>${esc(p.category||"Tanpa kategori")}</small></div><button class="delete-btn" data-id="${esc(p.id)}">Hapus</button></div>`).join("");
  el.querySelectorAll(".delete-btn").forEach(btn=>btn.addEventListener("click",async()=>{
    if(!confirm("Hapus karya ini?"))return;
    const {error}=await db.from("projects").delete().eq("id",btn.dataset.id);
    message("dashboard-message",error?error.message:"Karya dihapus.");await loadAdminProjects();
  }));
}
$("refresh").addEventListener("click",loadAdminProjects);
showSession();