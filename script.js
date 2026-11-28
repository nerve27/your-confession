// 1. URL & ANON KEY SUPABASE
const SUPABASE_URL = "https://hbnnjerodehlzvrlgsby.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_gJuWVFgosxN8HSl-AZGfAQ_zdbxF6yC";

// 2. GANTI DENGAN EMAIL ADMIN MILIKMU
const ADMIN_EMAIL = "ebillahnerosh@gmail.com";

const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

let currentUser = null;
let currentUsername = "";
let isAdmin = false;
let currentVisibility = "public";
let adminFilter = "all";

// Banner Notifikasi
function showBanner(pesan, isError = false) {
    const banner = document.getElementById("toast-banner");
    banner.textContent = pesan;
    banner.classList.toggle("error", isError);
    banner.style.display = "block";
    setTimeout(() => {
        banner.style.display = "none";
    }, 4500);
}

// Perpindahan Halaman
function bukaHalamanMasuk() {
    document.getElementById("register-page").style.display = "none";
    document.getElementById("login-page").style.display = "block";
    document.getElementById("app-section").style.display = "none";
}

function bukaHalamanDaftar() {
    document.getElementById("register-page").style.display = "block";
    document.getElementById("login-page").style.display = "none";
    document.getElementById("app-section").style.display = "none";
}

// 1. PROSES BUAT AKUN
async function registerUser() {
    const rawUsername = document.getElementById("reg-username").value.trim().toLowerCase();
    const email = document.getElementById("reg-email").value.trim();
    const password = document.getElementById("reg-pass").value;
    const btn = document.getElementById("btn-register");

    if (!rawUsername || !email || !password) {
        return showBanner("Username, email, dan password wajib diisi!", true);
    }
    if (/\s/.test(rawUsername)) {
        return showBanner("Username tidak boleh menggunakan spasi!", true);
    }
    if (password.length < 6) {
        return showBanner("Password minimal 6 karakter!", true);
    }

    btn.disabled = true;
    btn.textContent = "Membuat akun...";

    try {
        // Cek apakah username sudah dipakai
        const { data: existingUser } = await supabaseClient
            .from("profiles")
            .select("username")
            .eq("username", rawUsername)
            .maybeSingle();

        if (existingUser) {
            btn.disabled = false;
            btn.textContent = "Buat Akun";
            return showBanner("Username @" + rawUsername + " sudah dipakai!", true);
        }

        // Daftarkan akun ke Supabase Auth
        const { data, error } = await supabaseClient.auth.signUp({
            email: email,
            password: password,
            options: {
                data: { username: rawUsername }
            }
        });

        if (error) {
            if (error.message.toLowerCase().includes("already registered")) {
                return showBanner("Akun ini sudah terdaftar", true);
            }
            return showBanner("Gagal daftar: " + error.message, true);
        }

        // Simpan username ke tabel profiles
        if (data.user) {
            await supabaseClient.from("profiles").insert([
                { id: data.user.id, username: rawUsername, email: email }
            ]);
        }

        // Keluar sesi sementara agar user masuk lewat halaman Masuk Akun
        await supabaseClient.auth.signOut();

        // Bersihkan form daftar
        document.getElementById("reg-username").value = "";
        document.getElementById("reg-email").value = "";
        document.getElementById("reg-pass").value = "";

        // Pindah ke Halaman Masuk Akun & isi email otomatis
        bukaHalamanMasuk();
        document.getElementById("login-email").value = email;
        document.getElementById("login-pass").value = "";
        document.getElementById("login-pass").focus();
        showBanner("Akun Anda sudah dibuat ✅", false);

    } catch (err) {
        showBanner("Terjadi kesalahan jaringan, coba lagi.", true);
    } finally {
        btn.disabled = false;
        btn.textContent = "Buat Akun";
    }
}

// 2. PROSES MASUK AKUN
async function loginUser() {
    const email = document.getElementById("login-email").value.trim();
    const password = document.getElementById("login-pass").value;
    const btn = document.getElementById("btn-login");

    if (!email || !password) {
        return showBanner("Masukkan email dan password!", true);
    }

    btn.disabled = true;
    btn.textContent = "Memproses...";

    try {
        const { data, error } = await supabaseClient.auth.signInWithPassword({
            email: email,
            password: password
        });

        if (error) {
            return showBanner("Gagal masuk: Email atau sandi salah", true);
        }

        document.getElementById("login-pass").value = "";
        masukKeDashboard(data.user);
    } catch (err) {
        showBanner("Gagal terhubung ke server, coba lagi.", true);
    } finally {
        btn.disabled = false;
        btn.textContent = "Masuk ke Akun";
    }
}

// Keluar Akun
async function logoutUser() {
    await supabaseClient.auth.signOut();
    currentUser = null;
    currentUsername = "";
    isAdmin = false;
    bukaHalamanDaftar();
    document.getElementById("user-bar").style.display = "none";
}

// Tampilkan Halaman Pembuat Puisi / Admin
function masukKeDashboard(user) {
    currentUser = user;
    isAdmin = (user.email.toLowerCase() === ADMIN_EMAIL.toLowerCase());
    currentUsername = (user.user_metadata && user.user_metadata.username) 
        ? user.user_metadata.username 
        : user.email.split("@")[0];

    document.getElementById("register-page").style.display = "none";
    document.getElementById("login-page").style.display = "none";
    document.getElementById("app-section").style.display = "block";
    document.getElementById("user-bar").style.display = "flex";

    if (isAdmin) {
        document.getElementById("user-info").textContent = "👑 Admin (@" + currentUsername + ")";
        document.getElementById("write-poem-box").style.display = "none";
        document.getElementById("admin-panel").style.display = "block";
    } else {
        document.getElementById("user-info").textContent = "✍️ @" + currentUsername;
        document.getElementById("write-poem-box").style.display = "block";
        document.getElementById("admin-panel").style.display = "none";
        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    loadPoems();
}

// Cek sesi login saat halaman pertama dibuka
window.addEventListener("DOMContentLoaded", async () => {
    const { data: { session } } = await supabaseClient.auth.getSession();
    if (session && session.user) {
        masukKeDashboard(session.user);
    } else {
        bukaHalamanDaftar();
    }
});

// Pilih Publik / Privat
function setVisibility(vis) {
    currentVisibility = vis;
    document.getElementById("opt-public").classList.toggle("active", vis === "public");
    document.getElementById("opt-private").classList.toggle("active", vis === "private");
}

// Filter Admin
function setAdminFilter(filter) {
    adminFilter = filter;
    document.getElementById("filter-all").classList.toggle("active", filter === "all");
    document.getElementById("filter-public").classList.toggle("active", filter === "public");
    document.getElementById("filter-private").classList.toggle("active", filter === "private");
    loadPoems();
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

    if (!isAdmin) {
        poems = poems.filter(p => p.visibility === "public" || p.author_id === currentUser.id);
    } else {
        document.getElementById("admin-stats").textContent = `Mode Admin • Total Puisi: ${poems.length}`;
        if (adminFilter !== "all") {
            poems = poems.filter(p => p.visibility === adminFilter);
        }
    }

    renderPoems(poems);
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

// Buka / Tutup Form Edit Puisi
function toggleEditForm(id) {
    const box = document.getElementById(`edit-box-${id}`);
    box.style.display = (box.style.display === "none") ? "block" : "none";
}

// Simpan Perubahan Judul, Isi, dan Status Publik/Privat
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


// Pin / Hapus Puisi (Admin)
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
