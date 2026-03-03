const API_URL = "https://pruebinha-production.up.railway.app";

const $ = (sel) => document.querySelector(sel);

const apiStatus = $("#apiStatus");
const apiDot = $("#apiDot");

const listEl = $("#list");
const countLabel = $("#countLabel");
const loader = $("#loader");
const messageEl = $("#message");

const createForm = $("#createForm");
const nameInput = $("#nameInput");
const refreshBtn = $("#refreshBtn");

function setLoading(isLoading) {
  loader.classList.toggle("hidden", !isLoading);
  loader.classList.toggle("flex", isLoading);
}

function showMessage(text, type = "ok") {
  messageEl.textContent = text;

  messageEl.classList.remove(
    "hidden",
    "border-emerald-400/30",
    "bg-emerald-400/10",
    "text-emerald-200",
    "border-rose-400/30",
    "bg-rose-400/10",
    "text-rose-200"
  );

  if (type === "err") {
    messageEl.classList.add(
      "border-rose-400/30",
      "bg-rose-400/10",
      "text-rose-200"
    );
  } else {
    messageEl.classList.add(
      "border-emerald-400/30",
      "bg-emerald-400/10",
      "text-emerald-200"
    );
  }

  window.clearTimeout(showMessage._t);
  showMessage._t = window.setTimeout(() => {
    messageEl.classList.add("hidden");
  }, 2600);
}

async function request(path, options = {}) {
  const url = `${API_URL}${path}`;

  const res = await fetch(url, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  });

  const text = await res.text();
  let data = null;

  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text || null;
  }

  if (!res.ok) {
    const msg = data?.message || `Error HTTP ${res.status} en ${path}`;
    throw new Error(msg);
  }

  return data;
}

async function pingAPI() {
  try {
    await request("/");
    apiStatus.childNodes[2].textContent = "API: conectada";
    apiStatus.classList.remove("border-white/10");
    apiStatus.classList.add("border-emerald-400/25", "text-emerald-200");
    apiDot.classList.remove("bg-slate-400");
    apiDot.classList.add("bg-emerald-400");
  } catch {
    apiStatus.childNodes[2].textContent = "API: sin conexión";
    apiStatus.classList.remove("border-white/10");
    apiStatus.classList.add("border-rose-400/25", "text-rose-200");
    apiDot.classList.remove("bg-slate-400");
    apiDot.classList.add("bg-rose-400");
  }
}

function renderEmpty() {
  listEl.innerHTML = `
    <li class="rounded-xl border border-white/10 bg-white/5 px-3 py-3 text-sm text-slate-400">
      No hay estudiantes aún. Agrega el primero arriba.
    </li>
  `;
}

function renderList(students) {
  countLabel.textContent = String(students.length);
  listEl.innerHTML = "";

  if (!students.length) {
    renderEmpty();
    return;
  }

  for (const s of students) {
    const li = document.createElement("li");
    li.className =
      "rounded-2xl border border-white/10 bg-white/5 p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between";

    const left = document.createElement("div");

    const name = document.createElement("div");
    name.className = "font-semibold tracking-tight";
    name.textContent = s.name;

    const id = document.createElement("div");
    id.className = "mt-1 text-xs text-slate-400";
    id.textContent = `ID: ${s.id}`;

    left.appendChild(name);
    left.appendChild(id);

    const right = document.createElement("div");
    right.className = "flex items-center gap-2";

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.textContent = "Editar";
    editBtn.className =
      "rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10";

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.textContent = "Eliminar";
    delBtn.className =
      "rounded-xl border border-rose-400/25 bg-rose-400/10 px-3 py-2 text-xs font-semibold text-rose-200 hover:bg-rose-400/15";

    right.appendChild(editBtn);
    right.appendChild(delBtn);

    let editing = false;
    let editRow = null;

    editBtn.addEventListener("click", () => {
      editing = !editing;

      if (editing) {
        editBtn.textContent = "Cancelar";

        editRow = document.createElement("div");
        editRow.className = "mt-3 flex items-center gap-2";

        const input = document.createElement("input");
        input.value = s.name;
        input.autocomplete = "off";
        input.className =
          "w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2 text-sm outline-none focus:border-gold-400/40 focus:ring-4 focus:ring-gold-400/10";

        const saveBtn = document.createElement("button");
        saveBtn.type = "button";
        saveBtn.textContent = "Guardar";
        saveBtn.className =
          "shrink-0 rounded-xl border border-emerald-400/25 bg-emerald-400/10 px-3 py-2 text-xs font-semibold text-emerald-200 hover:bg-emerald-400/15";

        saveBtn.addEventListener("click", async () => {
          const newName = input.value.trim();
          if (newName.length < 2) {
            showMessage(
              "El nombre debe tener al menos 2 caracteres.",
              "err"
            );
            return;
          }

          try {
            setLoading(true);
            await request(`/students/${s.id}`, {
              method: "PUT",
              body: JSON.stringify({ name: newName }),
            });
            showMessage("Estudiante actualizado ✅");
            await loadStudents();
          } catch (e) {
            showMessage(e.message || "No se pudo actualizar.", "err");
          } finally {
            setLoading(false);
          }
        });

        editRow.appendChild(input);
        editRow.appendChild(saveBtn);
        left.appendChild(editRow);
      } else {
        editBtn.textContent = "Editar";
        if (editRow) editRow.remove();
      }
    });

    delBtn.addEventListener("click", async () => {
      const ok = confirm(`¿Eliminar a "${s.name}"?`);
      if (!ok) return;

      try {
        setLoading(true);
        await request(`/students/${s.id}`, { method: "DELETE" });
        showMessage("Estudiante eliminado ✅");
        await loadStudents();
      } catch (e) {
        showMessage(e.message || "No se pudo eliminar.", "err");
      } finally {
        setLoading(false);
      }
    });

    li.appendChild(left);
    li.appendChild(right);
    listEl.appendChild(li);
  }
}

async function loadStudents() {
  try {
    setLoading(true);
    const students = await request("/students");
    renderList(Array.isArray(students) ? students : []);
  } catch (e) {
    renderEmpty();
    showMessage(
      `No se pudo cargar la lista. Revisa API_URL y que el backend esté corriendo. (${e.message})`,
      "err"
    );
  } finally {
    setLoading(false);
  }
}

createForm.addEventListener("submit", async (ev) => {
  ev.preventDefault();
  const name = nameInput.value.trim();

  if (name.length < 2) {
    showMessage(
      "Escribe un nombre válido (mínimo 2 caracteres).",
      "err"
    );
    return;
  }

  try {
    setLoading(true);
    await request("/students", {
      method: "POST",
      body: JSON.stringify({ name }),
    });
    nameInput.value = "";
    showMessage("Estudiante creado ✅");
    await loadStudents();
  } catch (e) {
    showMessage(e.message || "No se pudo crear.", "err");
  } finally {
    setLoading(false);
  }
});

refreshBtn.addEventListener("click", loadStudents);

(async function init() {
  await pingAPI();
  await loadStudents();
})();