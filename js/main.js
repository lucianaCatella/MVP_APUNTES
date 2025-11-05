/* ====== main.js - Manejo de usuarios y apuntes en localStorage ====== */

/* Keys */
const USERS_KEY = "apuntesu_users_v1";
const APUNTES_KEY = "apuntesu_apuntes_v1";
const SESSION_KEY = "apuntesu_session_v1";

/* --- Utilidades --- */
function getUsers() {
  const raw = localStorage.getItem(USERS_KEY);
  return raw ? JSON.parse(raw) : [];
}
function saveUsers(u) { localStorage.setItem(USERS_KEY, JSON.stringify(u)); }

function getApuntes() {
  const raw = localStorage.getItem(APUNTES_KEY);
  return raw ? JSON.parse(raw) : [];
}
function saveApuntes(a) { localStorage.setItem(APUNTES_KEY, JSON.stringify(a)); }

function setSession(username) {
  localStorage.setItem(SESSION_KEY, username);
}
function clearSession() { localStorage.removeItem(SESSION_KEY); }
function getSession() { return localStorage.getItem(SESSION_KEY); }

function toBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result);
    reader.onerror = (error) => reject(error);
  });
}

/** Inicial del avatar */
function getAvatarInitial(username) {
  if (!username) return 'U';
  return username[0].toUpperCase();
}

/* --- Seed Data (Datos de ejemplo) --- */
function seedDataIfEmpty() {
  if (!localStorage.getItem(USERS_KEY)) {
    const usuarios = [
      { username: "demo", password: "demo123" },
      { username: "helena", password: "123" }
    ];
    saveUsers(usuarios);
  }
  if (!localStorage.getItem(APUNTES_KEY)) {
    const now = Date.now();
    const sample = [
      { 
        id: now, 
        titulo: "Diagrama de Flujo - Lámpara", 
        materia: "Algoritmos", 
        tema: "Ejemplo de un diagrama de flujo simple.", 
        archivoData: "https://i.imgur.com/8QpWqR4.png",
        archivoTipo: "image",
        owner: "helena", 
        likes: 21, 
        comentarios: ["¡Qué buen ejemplo!", "Simple y al punto."] 
      },
      { 
        id: now + 1, 
        titulo: "Resumen Derivadas", 
        materia: "Matemática I", 
        tema: "Reglas y ejemplos de derivación", 
        archivoData: "https://via.placeholder.com/400x200.png?text=Resumen+Derivadas",
        archivoTipo: "image",
        owner: "demo", 
        likes: 4, 
        comentarios: ["¡Muy buen resumen, me salvó!", "Faltaría la regla de L'Hôpital"] 
      },
      { 
        id: now + 2, 
        titulo: "Listas enlazadas", 
        materia: "Algoritmos", 
        tema: "Inserción y eliminación en listas", 
        archivoData: "listas_enlazadas.pdf", 
        archivoTipo: "pdf",
        owner: "demo", 
        likes: 2, 
        comentarios: ["Gracias por compartir"] 
      },
      { 
        id: now + 3, 
        titulo: "Modelo Entidad-Relación", 
        materia: "Base de Datos", 
        tema: "Diagrama DER y cardinalidad", 
        archivoData: "https://via.placeholder.com/400x200.png?text=Diagrama+DER",
        archivoTipo: "image",
        owner: "helena", 
        likes: 8, 
        comentarios: [] 
      }
    ];
    saveApuntes(sample);
  }
}

/* Redirect a login si no hay sesión */
function requireLogin() {
  const u = getSession();
  if (!u) {
    window.location.href = "login.html";
    return false;
  }
  return true;
}

/* ---- LOGIN / REGISTER ---- */
function initLogin() {
  seedDataIfEmpty();

  const formLogin = document.getElementById("formLogin");
  const formReg = document.getElementById("formRegister");
  const loginMsg = document.getElementById("loginMsg");
  const goRegister = document.getElementById("goRegister");

  if (!formLogin || !formReg) return;
  
  goRegister.addEventListener("click", () => {
    setTimeout(() => {
      const el = document.getElementById("regUser");
      if (el) el.focus();
    }, 500); 
  });

  formLogin.addEventListener("submit", (e) => {
    e.preventDefault();
    const u = document.getElementById("loginUser").value.trim();
    const p = document.getElementById("loginPass").value;
    const users = getUsers();
    const found = users.find(x => x.username === u && x.password === p);
    if (found) {
      setSession(u);
      window.location.href = "index.html";
    } else {
      loginMsg.textContent = "Usuario o contraseña incorrectos.";
      loginMsg.style.color = "crimson";
      setTimeout(() => { loginMsg.textContent = ""; }, 2500);
    }
  });

  formReg.addEventListener("submit", (e) => {
    e.preventDefault();
    const u = document.getElementById("regUser").value.trim();
    const p = document.getElementById("regPass").value;
    const p2 = document.getElementById("regPass2").value;
    if (!u || !p) return alert("Completá todos los campos.");
    if (p !== p2) return alert("Las contraseñas no coinciden.");
    const users = getUsers();
    if (users.find(x => x.username === u)) return alert("El usuario ya existe. Elegí otro.");
    users.push({ username: u, password: p });
    saveUsers(users);
    alert("Cuenta creada. Ya podés iniciar sesión.");
    
    const modalEl = document.getElementById('modalRegister');
    const modalInstance = bootstrap.Modal.getInstance(modalEl);
    if (modalInstance) modalInstance.hide();
    
    setSession(u);
    window.location.href = "index.html";
  });
}

/* ---- HOME (index.html) ---- */
function initHome() {
  if (!requireLogin()) return;
  seedDataIfEmpty();

  const listaEl = document.getElementById("listaApuntes");
  const buscador = document.getElementById("buscador");
  const alerta = document.getElementById("alerta");
  const userBtn = document.getElementById("userBtn");
  const logoutBtn = document.getElementById("logoutBtn");

  const currentUser = getSession();
  if (userBtn) userBtn.textContent = currentUser ? currentUser : "Mi perfil";

  function render(apuntes) {
    listaEl.innerHTML = "";
    const container = document.createElement("div");
    container.className = "col-md-10 col-lg-8 mx-auto";
    
    if (!apuntes.length) {
      container.innerHTML = `
        <div class="text-center py-5">
          <p class="text-muted">No se encontraron apuntes. Probá a <a href="subir.html">subir uno</a>.</p>
        </div>`;
      listaEl.appendChild(container);
      return;
    }

    for (const a of apuntes) {
      const card = document.createElement("div");
      card.className = "card card-apunte p-3 p-md-4";
      
      const imgPreview = (a.archivoTipo === 'image')
        ? `<img src="${a.archivoData}" class="card-img-preview" alt="${a.titulo}">`
        : '';

      const archivoTexto = (a.archivoTipo === 'pdf')
        ? `<small class="text-muted d-block mt-2">Archivo: ${a.archivoData}</small>`
        : '';

      const avatar = getAvatarInitial(a.owner);

      card.innerHTML = `
        <div class="post-header">
          <div class="post-avatar">${avatar}</div>
          <span class="post-user">${a.owner}</span>
        </div>

        <div class="post-body">
          <span class="badge mb-2">${a.materia}</span>
          <h5 class="card-title">${a.titulo}</h5>
          <p class="small text-muted mb-2">${a.tema}</p>
          ${imgPreview}
          ${archivoTexto}
        </div>
        
        <div class="post-actions">
          <button class="btn-action" data-like="${a.id}">👍</button>
          <span class="likes">${a.likes} likes</span>
          <a class="btn-link ms-auto" href="detalle.html?id=${a.id}">Ver detalle / Comentar</a>
        </div>
      `;
      container.appendChild(card);
    }
    listaEl.appendChild(container);

    // events
    listaEl.querySelectorAll("button[data-like]").forEach(btn => {
      btn.addEventListener("click", () => {
        const id = Number(btn.getAttribute("data-like"));
        toggleLike(id);
      });
    });
  }

  function filtrarYRender() {
    const q = buscador.value.trim().toLowerCase();
    let apuntes = getApuntes();
    if (q) apuntes = apuntes.filter(a =>
      (a.titulo + " " + a.tema + " " + a.materia + " " + a.owner).toLowerCase().includes(q)
    );
    render(apuntes.sort((a, b) => b.id - a.id)); 
  }

  function toggleLike(id) {
    const ap = getApuntes();
    const idx = ap.findIndex(x => x.id === id); 
    if (idx >= 0) {
      ap[idx].likes = (ap[idx].likes || 0) + 1;
      saveApuntes(ap);
      if (alerta) {
        alerta.classList.remove("d-none");
        alerta.textContent = `Le diste like a "${ap[idx].titulo}"`;
        setTimeout(() => alerta.classList.add("d-none"), 1500);
      }
      filtrarYRender();
    }
  }

  if (buscador) buscador.addEventListener("input", filtrarYRender);

  if (logoutBtn) {
    logoutBtn.addEventListener("click", () => {
      if (confirm("¿Estás seguro de que querés salir?")) {
        clearSession();
        window.location.href = "login.html";
      }
    });
  }

  filtrarYRender();
}

/* ---- SUBIR (subir.html) ---- */
function initSubir() {
  if (!requireLogin()) return;
  const form = document.getElementById("formSubir");
  if (!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const titulo = document.getElementById("titulo").value.trim();
    const materia = document.getElementById("materia").value.trim();
    const tema = document.getElementById("tema").value.trim();
    const archivoInput = document.getElementById("archivo");
    
    let archivoData = "archivo_simulado.pdf";
    let archivoTipo = "pdf"; 

    const file = archivoInput && archivoInput.files && archivoInput.files.length ? archivoInput.files[0] : null;

    if (file) {
      if (file.type.startsWith("image/")) {
        try {
          archivoData = await toBase64(file);
          archivoTipo = "image";
        } catch (error) {
          console.error("Error convirtiendo imagen:", error);
          alert("Hubo un error al procesar la imagen.");
          return;
        }
      } else {
        archivoData = file.name;
        archivoTipo = "pdf";
      }
    }

    if (!titulo || !materia || !tema) return alert("Completá todos los campos.");

    const apuntes = getApuntes();
    const nuevo = {
      id: Date.now(),
      titulo, materia, tema,
      archivoData, 
      archivoTipo,
      owner: getSession(),
      likes: 0,
      comentarios: []
    };
    apuntes.unshift(nuevo); 
    saveApuntes(apuntes);
    alert("Apunte subido correctamente.");
    window.location.href = "index.html";
  });
}

/* ---- DETALLE (detalle.html) ---- */
function getQueryParam(name) {
  const url = new URL(window.location.href);
  return url.searchParams.get(name);
}

function initDetalle() {
  if (!requireLogin()) return;
  const id = Number(getQueryParam("id"));
  if (!id) return alert("ID de apunte no especificado.");

  const ap = getApuntes();
  const nota = ap.find(x => x.id === id);
  if (!nota) return alert("Apunte no encontrado.");

  // Datos del post
  document.getElementById("dTitulo").textContent = nota.titulo;
  document.getElementById("dMateria").textContent = nota.materia;
  document.getElementById("dTema").textContent = nota.tema;
  
  const previewEl = document.getElementById("dArchivoPreview");
  const archivoEl = document.getElementById("dArchivo");

  if (nota.archivoTipo === 'image') {
    previewEl.innerHTML = `
      <img src="${nota.archivoData}" class="img-fluid rounded shadow-sm" style="max-height: 500px;" alt="${nota.titulo}">
    `;
    archivoEl.textContent = ""; 
  } else {
    previewEl.innerHTML = ''; 
    archivoEl.innerHTML = `<a href="#" id="viewPdfLink" class="btn btn-outline-secondary btn-sm">Ver archivo: ${nota.archivoData}</a>`;
    
    const pdfLink = document.getElementById("viewPdfLink");
    if (pdfLink) {
      pdfLink.addEventListener("click", (e) => {
        e.preventDefault();
        alert(`Simulación: Abriendo el archivo "${nota.archivoData}"...\n\n(En una app real, esto abriría el PDF)`);
      });
    }
  }

  // Comentarios
  const list = document.getElementById("comentList");
  const currentUser = getSession();

  function renderComments() {
    list.innerHTML = "";
    if (!nota.comentarios || !nota.comentarios.length) {
      list.innerHTML = `<li class="list-group-item text-muted small">No hay comentarios aún. ¡Sé el primero!</li>`;
      return;
    }
    nota.comentarios.forEach((c, i) => {
      const li = document.createElement("li");
      li.className = "list-group-item d-flex justify-content-between align-items-start";
      
      // Si el comentario ya viene formateado (owner: texto) no tocamos
      const isHtml = /<strong>.*:<\/strong>/.test(c);
      let commentHtml = c;
      if (!isHtml) {
        // Formato viejo -> lo mostramos con el owner del post
        const safe = String(c).replace(/</g, "&lt;").replace(/>/g, "&gt;");
        commentHtml = `<strong>${nota.owner}:</strong> ${safe}`;
      }

      const delBtn = (nota.owner === currentUser)
        ? `<button class="btn btn-sm btn-outline-danger" data-del="${i}">x</button>`
        : '';

      li.innerHTML = `
        <div>${commentHtml}</div>
        <div>${delBtn}</div>
      `;
      list.appendChild(li);
    });
    
    list.querySelectorAll("button[data-del]").forEach(btn => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.getAttribute("data-del"));
        nota.comentarios.splice(idx, 1);
        const apuntes = getApuntes();
        const idxAp = apuntes.findIndex(x => x.id === nota.id);
        apuntes[idxAp] = nota;
        saveApuntes(apuntes);
        renderComments();
      });
    });
  }

  renderComments();

  const form = document.getElementById("addCommentForm");
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const text = document.getElementById("newComment").value.trim();
    if (!text) return;
    
    const sanitizedText = text.replace(/</g, "&lt;").replace(/>/g, "&gt;");
    nota.comentarios.push(`<strong>${currentUser}:</strong> ${sanitizedText}`);
    
    const apuntes = getApuntes();
    const idx = apuntes.findIndex(x => x.id === nota.id);
    apuntes[idx] = nota;
    saveApuntes(apuntes);
    document.getElementById("newComment").value = "";
    renderComments();
  });
}

/* ---- PERFIL (perfil.html) ---- */
function initPerfil() {
  if (!requireLogin()) return;
  const user = getSession();
  const title = document.getElementById("perfilTitle");
  const userEl = document.getElementById("perfilUser");
  const cont = document.getElementById("misApuntes");

  title.textContent = "Mis Apuntes";
  userEl.textContent = `Usuario: ${user}`;

  function render() {
    const apuntes = getApuntes().filter(a => a.owner === user);
    cont.innerHTML = "";
    if (!apuntes.length) {
      cont.innerHTML = `
        <div class="col-12 text-center py-5">
          <p class="text-muted">No subiste ningún apunte todavía. <a href="subir.html">¡Subí el primero!</a></p>
        </div>`;
      return;
    }

    const container = document.createElement("div");
    container.className = "col-md-10 col-lg-8 mx-auto";
    
    for (const a of apuntes) {
      const card = document.createElement("div");
      card.className = "card card-apunte p-3 p-md-4";
      
      const imgPreview = (a.archivoTipo === 'image')
        ? `<img src="${a.archivoData}" class="card-img-preview" alt="${a.titulo}">`
        : '';
      const archivoTexto = (a.archivoTipo === 'pdf')
        ? `<small class="text-muted d-block mt-2">Archivo: ${a.archivoData}</small>`
        : '';
      const avatar = getAvatarInitial(a.owner);

      card.innerHTML = `
        <div class="post-header">
          <div class="post-avatar">${avatar}</div>
          <span class="post-user">${a.owner}</span>
        </div>
        <div class="post-body">
          <span class="badge mb-2">${a.materia}</span>
          <h5 class="card-title">${a.titulo}</h5>
          <p class="small text-muted mb-2">${a.tema}</p>
          ${imgPreview}
          ${archivoTexto}
        </div>
        <div class="post-actions">
          <span class="likes">${a.likes} likes</span>
          <a class="btn-link ms-auto me-2" href="detalle.html?id=${a.id}">Ver / Comentar</a>
          <button class="btn btn-sm btn-outline-danger" data-del="${a.id}">Eliminar</button>
        </div>
      `;
      container.appendChild(card);
    }
    cont.appendChild(container);

    // Eliminar
    cont.querySelectorAll("button[data-del]").forEach(btn => {
      btn.addEventListener("click", () => {
        const id = Number(btn.getAttribute("data-del"));
        if (!confirm("¿Estás seguro de que querés eliminar este apunte?")) return;
        let apuntes = getApuntes();
        apuntes = apuntes.filter(x => x.id !== id);
        saveApuntes(apuntes);
        render();
      });
    });
  }

  render();
}

/* ---- Export ---- */
window.initLogin = initLogin;
window.initHome = initHome;
window.initSubir = initSubir;
window.initDetalle = initDetalle;
window.initPerfil = initPerfil;

/* seed para asegurarse datos al cargar cualquier página */
seedDataIfEmpty();
