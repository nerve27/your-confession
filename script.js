// 1. KONFIGURASI SUPABASE (Ganti dengan Anon Key aslimu yang utuh!)
const SUPABASE_URL = "https://hbnnjerodehlzvrlgsby.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_gJuWVFgosxN8HSl-AZGfAQ_zdbxF6yC"; 

const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

let currentUser = null;
let currentUsername = "";
let isAdmin = false;
let currentVisibility = "public";
let adminFilter = "all";
let myAllPoems = [];
let currentMyFilter = 'all';

// Pindah Halaman
function bukaHalamanMasuk() {
    document.getElementById("register-page").style.display = "none";
    document.getElementById("login-page").style.display = "block";
}

function bukaHalamanDaftar() {
    document.getElementById("login-page").style.display = "none";
    document.getElementById("register-page").style.display = "block";
}

// Banner Notifikasi (Sudah disesuaikan ke toast-banner)
function showBanner(message, isError = false) {
    const banner = document.getElementById("toast-banner");
    if (!banner) return alert(message);
    
    banner.textContent = message;
    banner.style.background = isError ? "#d9534f" : "#5cb85c";
    banner.style.display = "block";
    setTimeout(() => {
        banner.style.display = "none";
    }, 4000);
}

function setVisibility(vis) {
    currentVisibility = vis;
    document.getElementById("opt-public").classList.toggle("active", vis === "public");
    document.getElementById("opt-private").classList.toggle("active", vis === "private");
}

// Fitur Buat Akun
async function registerUser() {
    const username = document.getElementById("reg-username").value.trim();
    const email = document.getElementById("reg-email").value.trim();
    const password = document.getElementById("reg-pass").value.trim();
    const btn = document.getElementById("btn-register");

    if (!username || !email || !password) {
        return showBanner("Semua kolom harus diisi!", true);
    }

    btn.disabled = true;
    btn.textContent = "Memproses...";

    const { data, error } = await supabaseClient.auth.signUp({
        email: email,
        password: password,
        options: {
            data: { username: username }
        }
    });

    btn.disabled = false;
    btn.textContent = "Buat Akun";

    if (error) {
        return showBanner("Gagal buat akun: " + error.message, true);
    }

    showBanner("Akun berhasil dibuat! Silakan masuk.", false);
    bukaHalamanMasuk();
}

// Fitur Masuk Akun
async function loginUser() {
    const email = document.getElementById("login-email").value.trim();
    const password = document.getElementById("login-pass").value.trim();
    const btn = document.getElementById("btn-login");

    if (!email || !password) {
        return showBanner("Email dan password harus diisi!", true);
    }

    // Login Admin
    if (email === "ebillahnerosh@gmail.com" || (email === "admin@admin.com" && password === "admin123")) {
        isAdmin = true;
        currentUser = { id: "admin-id" };
        currentUsername = "Admin";
        masukKeAplikasi();
        return;
    }

    btn.disabled = true;
    btn.textContent = "Memeriksa...";

    const { data, error } = await supabaseClient.auth.signInWithPassword({
        email: email,
        password: password
    });

    btn.disabled = false;
    btn.textContent = "Masuk ke Akun";

    if (error) {
        return showBanner("Gagal masuk: " + error.message, true);
    }

    currentUser = data.user;
    currentUsername = data.user.user_metadata?.username || email.split("@")[0];
    isAdmin = false;
    
    masukKeAplikasi();
}

function masukKeAplikasi() {
    document.getElementById("register-page").style.display = "none";
    document.getElementById("login-page").style.display = "none";
    document.getElementById("app-section").style.display = "block";
    
    const userBar = document.getElementById("user-bar");
    const userInfo = document.getElementById("user-info");
    if (userBar) userBar.style.display = "flex";
    if (userInfo) userInfo.textContent = `Halo, @${currentUsername} ${isAdmin ? "(Admin)" : ""}`;

    if (isAdmin) {
        document.getElementById("write-poem-box").style.display = "none";
        document.getElementById("admin-panel").style.display = "block";
    } else {
        document.getElementById("write-poem-box").style.display = "block";
        document.getElementById("admin-panel").style.display = "none";
    }

    loadPoems();
}

function logoutUser() {
    supabaseClient.auth.signOut();
    currentUser = null;
    currentUsername = "";
    isAdmin = false;
    const userBar = document.getElementById("user-bar");
    if (userBar) userBar.style.display = "none";
    document.getElementById("app-section").style.display = "none";
    document.getElementById("login-page").style.display = "block";
}

// Kirim Puisi
async function addPoem() {
    if (!currentUser || isAdmin) return;

    const title = document.getElementById("title").value.trim();
    const content = document.getElementById("content").value.trim();
    const btn = document.getElementById("btn-kirim");

    if (!title || !content) {
        return showBanner("Judul dan isi puisi tidak boleh kosong!", true);
    }

    btn.disabled = true;
    btn.textContent = "Mengirim...";

    const { error } = await supabaseClient.from("poems").insert([
        {
            title: title,
            content: content,
            author_username: currentUsername,
            author_id: currentUser.id,
            visibility: currentVisibility,
            pinned: false
        }
    ]);

    btn.disabled = false;
    btn.textContent = "Kirim Puisi";

    if (error) {
        return showBanner("Gagal mengirim puisi: " + error.message, true);
    }

    document.getElementById("title").value = "";
    document.getElementById("content").value = "";
    setVisibility("public");
    showBanner("Puisi berhasil dikirim ✅", false);
    loadPoems();
}

// Muat Daftar Puisi
async function loadPoems() {
    const { data, error } = await supabaseClient
        .from("poems")
        .select("*")
        .order("pinned", { ascending: false })
        .order("created_at", { ascending: false });

    if (error) return;

    let poems = data || [];
    const filterBox = document.getElementById("user-filters");

    if (!isAdmin) {
        myAllPoems = poems.filter(p => p.visibility === "public" || p.author_id === currentUser.id);
        if (filterBox) filterBox.style.display = "flex";
        poems = applyMyFilter(myAllPoems);
    } else {
        if (filterBox) filterBox.style.display = "none";
        document.getElementById("admin-stats").textContent = `Mode Admin • Total Puisi: ${poems.length}`;
        if (adminFilter !== "all") {
            poems = poems.filter(p => p.visibility === adminFilter);
        }
    }

    renderPoems(poems);
}

function applyMyFilter(poemsList) {
    if (currentMyFilter === 'public') {
        return poemsList.filter(p => p.author_id === currentUser.id && p.visibility === 'public');
    } else if (currentMyFilter === 'private') {
        return poemsList.filter(p => p.author_id === currentUser.id && p.visibility === 'private');
    }
    return poemsList;
}

function filterMyPoems(type) {
    currentMyFilter = type;
    const buttons = document.querySelectorAll('#user-filters .filter-btn');
    buttons.forEach(btn => btn.style.background = '#1a1a1a');
    event.target.style.background = '#333';
    loadPoems();
}

function setAdminFilter(type) {
    adminFilter = type;
    loadPoems();
}

function renderPoems(poems) {
    const list = document.getElementById("poem-list");
    list.innerHTML = "";

    if (poems.length === 0) {
        list.innerHTML = `<p style="color:#777; text-align:center;">Belum ada puisi di kategori ini.</p>`;
        return;
    }

    poems.forEach((poem) => {
        const card = document.createElement("div");
        card.className = `poem-card ${poem.visibility === "private" ? "private" : ""} ${poem.pinned ? "pinned" : ""}`;

        const visBadge = poem.visibility === "private" ? "🔒 Privat" : "🌐 Publik";
        const pinBadge = poem.pinned ? "📌 Disematkan • " : "";
        const isOwner = currentUser && poem.author_id === currentUser.id;

        card.innerHTML = `
            <div class="poem-header">
                <h3 class="poem-title">${escapeHTML(poem.title)}</h3>
                <span class="badge">${pinBadge}${visBadge}</span>
            </div>
            <div class="poem-author">Oleh @${escapeHTML(poem.author_username)}</div>
            <div class="poem-body">${escapeHTML(poem.content)}</div>

            ${isOwner && !isAdmin ? `
                <div class="user-actions" style="margin-top: 12px;">
                    <button type="button" class="btn-edit" onclick="toggleEditForm(${poem.id})" style="background:#333; color:#fff; border:none; padding:6px 12px; border-radius:6px; cursor:pointer; font-size:0.85rem;">✏️ Edit Puisi</button>
                </div>
                <div id="edit-box-${poem.id}" style="display:none; margin-top:12px; padding-top:12px; border-top:1px solid #333;">
                    <input type="text" id="edit-title-${poem.id}" value="${escapeHTML(poem.title)}" placeholder="Judul baru..." style="width:100%; margin-bottom:8px; padding:8px; border-radius:6px; border:1px solid #444; background:#1a1a1a; color:#fff;">
                    <textarea id="edit-content-${poem.id}" rows="4" placeholder="Isi puisi baru..." style="width:100%; margin-bottom:8px; padding:8px; border-radius:6px; border:1px solid #444; background:#1a1a1a; color:#fff;">${escapeHTML(poem.content)}</textarea>
                    <select id="edit-vis-${poem.id}" style="width:100%; margin-bottom:10px; padding:8px; border-radius:6px; border:1px solid #444; background:#1a1a1a; color:#fff;">
                        <option value="public" ${poem.visibility === "public" ? "selected" : ""}>🌐 Publik</option>
                        <option value="private" ${poem.visibility === "private" ? "selected" : ""}>🔒 Privat</option>
                    </select>
                    <div style="display:flex; gap:8px;">
                        <button type="button" onclick="saveEditPoem(${poem.id})" style="background:#d49a6a; color:#111; font-weight:bold; border:none; padding:7px 14px; border-radius:6px; cursor:pointer;">Simpan</button>
                        <button type="button" onclick="toggleEditForm(${poem.id})" style="background:#444; color:#fff; border:none; padding:7px 14px; border-radius:6px; cursor:pointer;">Batal</button>
                    </div>
                </div>
            ` : ""}

            ${isAdmin ? `
                <div class="admin-actions">
                    <button class="btn-pin" onclick="togglePin(${poem.id}, ${poem.pinned})">
                        ${poem.pinned ? "Lepas Sematan" : "📌 Sematkan"}
                    </button>
                    <button class="btn-delete" onclick="deletePoem(${poem.id})">🗑️ Hapus</button>
                </div>
            ` : ""}
        `;

        list.appendChild(card);
    });
}

function toggleEditForm(id) {
    const box = document.getElementById(`edit-box-${id}`);
    box.style.display = (box.style.display === "none") ? "block" : "none";
}

async function saveEditPoem(id) {
    const newTitle = document.getElementById(`edit-title-${id}`).value.trim();
    const newContent = document.getElementById(`edit-content-${id}`).value.trim();
    const newVis = document.getElementById(`edit-vis-${id}`).value;

    if (!newTitle || !newContent) {
        return showBanner("Judul dan isi puisi tidak boleh kosong!", true);
    }

    const { error } = await supabaseClient
        .from("poems")
        .update({
            title: newTitle,
            content: newContent,
            visibility: newVis
        })
        .eq("id", id)
        .eq("author_id", currentUser.id);

    if (error) {
        return showBanner("Gagal mengedit puisi: " + error.message, true);
    }

    showBanner("Puisi berhasil diperbarui ✅", false);
    loadPoems();
}

async function togglePin(id, currentStatus) {
    if (!isAdmin) return;
    await supabaseClient.from("poems").update({ pinned: !currentStatus }).eq("id", id);
    loadPoems();
}

async function deletePoem(id) {
    if (!isAdmin) return;
    if (confirm("Hapus puisi ini secara permanen?")) {
        await supabaseClient.from("poems").delete().eq("id", id);
        loadPoems();
    }
}

function escapeHTML(str) {
    if (!str) return "";
    return str.replace(/[&<>'"]/g, tag => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;'
    }[tag]));
}
