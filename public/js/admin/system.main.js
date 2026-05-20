import ZemAlert from "/public/js/views/zem.alert.js";

class SystemManager {
  constructor() {
    this.system = {};
    this.alert = new ZemAlert();
    this.grid = document.getElementById("systemGrid");

    this.init();
  }

  async init() {
    await this.fetchSystem();

    this.initMetaBuilder();
    this.initLicenseGenerator();
    this.bindForms();
    this.bindModalReload();

    this.render();
  }

  /* ================= FETCH ================= */

  async fetchSystem() {
    const res = await fetch("/api/system");
    const data = await res.json();
    this.system = data.data || [{}];
    this.system = this.system[0];
  }

  /* ================= RENDER ================= */

  render() {
    const s = this.system;

    const infoContents = [
      `<i class="fa fa-info-circle mr-1"></i> ${s.name}`,
      `<i class="fa fa-code mr-1"></i> ${s.version}`,
    ];
    const ownerContents = [
      `<i class="fa fa-user mr-1"></i> ${s.owner_name || "--"}`,
      `<i class="fa fa-envelope mr-1"></i> ${s.owner_email || "--"}`,
    ];
    const licenseContents = [
      `<i class="fa fa-key mr-1"></i> ${s.license_key || "--"}`,
      `<i class="fa fa-shield mr-1"></i> ${s.license_status}`,
      `<i class="fa fa-calendar mr-1"></i> ${commun.formatDate(s.license_expires_at) || "--"}`,
    ];
    const accessContents = [
      `<i class="fa fa-users mr-1"></i> ${s.max_users}`,
      `<i class="fa fa-box mr-1"></i> ${s.max_products}`,
      `<i class="fa fa-eye mr-1"></i> ${s.maintenance ? "ON" : "OFF"}`,
    ];
    const featuresContents = [
      `<i class="fa fa-plus mr-1"></i> Custom features`,
      `<i class="fa fa-unlock-alt mr-1"></i> Custom permissions`,
      `<i class="fa fa-cog mr-1"></i> Custom settings`,
    ];

    this.grid.innerHTML = `
      ${this.card("System Info", infoContents, "#systemInfoModal")}
      ${this.card("Ownership", ownerContents, "#systemOwnerModal")}
      ${this.card("License", licenseContents, "#systemLicenseModal")}
      ${this.card("Access", accessContents, "#systemAccessModal")}
      ${this.card("Features", featuresContents, "#systemMetaModal")}
    `;

    this.fillForms();
  }

  card(title, contents, modal) {
    if (!Array.isArray(contents)) contents = [contents];
    return `
      <div class="col-md-6 pb-3">
        <div class="bg-light p-3 d-flex flex-column">
          <h6>${title}</h6>

          <hr>

          <div class="d-flex flex-wrap justify-content-between align-items-center">
            ${contents.map((c) => `<small>${c}</small>`).join("")}
          </div>

          <hr>
          <button class="btn btn-sm btn-primary ml-auto" data-toggle="modal" data-target="${modal}">
            Edit
          </button>
        </div>
      </div>
    `;
  }

  /* ================= FILL ================= */

  fillForms() {
    const s = this.system;

    Object.keys(s).forEach((k) => {
      document.querySelectorAll(`[name="${k}"]`).forEach((i) => {
        if (i.type !== "file") i.value = s[k] ?? "";
      });
    });

    this.loadMetaBuilder(s.meta);
  }

  /* ================= META BUILDER ================= */

  initMetaBuilder() {
    document.getElementById("addMetaField").onclick = () => {
      this.addMetaGroup();
    };
  }

  loadMetaBuilder(json) {
    const c = document.getElementById("metaContainer");
    c.innerHTML = "";

    let obj = {};
    try {
      obj = json ? (typeof json === "string" ? JSON.parse(json) : json) : {};
    } catch {}

    if (!Object.keys(obj).length) {
      this.addMetaGroup("features");
      return;
    }

    Object.entries(obj).forEach(([group, values]) => {
      this.addMetaGroup(group, values);
    });
  }

  addMetaField(k = "", v = "") {
    const row = document.createElement("div");
    row.className = "row mb-2";

    row.innerHTML = `
      <div class="col-md-5"><input class="form-control meta-key" value="${k}" placeholder="Key"></div>
      <div class="col-md-5"><input class="form-control meta-value" value="${v}" placeholder="Value"></div>
      <div class="col-md-2"><button class="btn btn-danger remove">X</button></div>
    `;

    row.querySelector(".remove").onclick = () => row.remove();

    document.getElementById("metaContainer").appendChild(row);
  }

  addMetaGroup(group = "", values = {}) {
    const container = document.getElementById("metaContainer");

    const box = document.createElement("div");
    box.className = "mb-3 border p-2 meta-group";

    box.innerHTML = `
    <div class="d-flex mb-2">
      <input class="form-control meta-group-key mr-2" value="${group}" placeholder="Group (features, permissions)">
      <button class="btn btn-danger remove-group">X</button>
    </div>

    <div class="meta-items"></div>

    <button type="button" class="btn btn-sm btn-outline-primary add-item mt-2">
      Add Item
    </button>
  `;

    box.querySelector(".remove-group").onclick = () => box.remove();

    const itemsContainer = box.querySelector(".meta-items");

    Object.entries(values || {}).forEach(([k, v]) => {
      this.addMetaItem(itemsContainer, k, v);
    });

    box.querySelector(".add-item").onclick = () =>
      this.addMetaItem(itemsContainer);

    container.appendChild(box);
  }

  addMetaItem(container, key = "", value = "") {
    const row = document.createElement("div");
    row.className = "row mb-2";

    row.innerHTML = `
    <div class="col-md-5">
      <input class="form-control meta-key" value="${key}" placeholder="Key">
    </div>

    <div class="col-md-5">
      <input class="form-control meta-value" value="${value}" placeholder="Value">
    </div>

    <div class="col-md-2">
      <button class="btn btn-danger remove">X</button>
    </div>
  `;

    // row.querySelector(".meta-value").value = String(value);

    row.querySelector(".remove").onclick = () => row.remove();

    container.appendChild(row);
  }

  /* ================= FORMS ================= */

  bindForms() {
    [
      "systemInfoForm",
      "systemOwnerForm",
      "systemLicenseForm",
      "systemAccessForm",
      "systemMetaForm",
    ].forEach((id) => this.submit(id));
  }

  submit(id) {
    const form = document.getElementById(id);
    if (!form) return;

    form.addEventListener("submit", async (e) => {
      e.preventDefault();

      const fd = new FormData(form);
      fd.set("id", 1);

      if (id === "systemMetaForm") {
        const result = {};

        document.querySelectorAll(".meta-group").forEach((groupEl) => {
          const groupKey = groupEl.querySelector(".meta-group-key").value;
          if (!groupKey) return;

          result[groupKey] = {};

          groupEl.querySelectorAll(".meta-items .row").forEach((row) => {
            const k = row.querySelector(".meta-key").value;
            let v = row.querySelector(".meta-value").value;

            if (!k) return;
            result[groupKey][k] = v;
          });
        });

        fd.set("meta", JSON.stringify(result));
      }

      const res = await fetch("/api/system/update", {
        method: "POST",
        body: fd,
      });

      const serv = await res.json();

      serv.status >= 400
        ? this.alert.error(serv.data.error)
        : this.alert.success(serv.data.message);

      await this.fetchSystem();
      this.render();

      $(`#${id.replace("Form", "Modal")}`).modal("hide");
    });
  }

  /* ================= MODAL FIX ================= */

  bindModalReload() {
    [
      "#systemInfoModal",
      "#systemOwnerModal",
      "#systemLicenseModal",
      "#systemAccessModal",
      "#systemMetaModal",
    ].forEach((id) => {
      $(id).on("show.bs.modal", () => this.fillForms());
    });
  }

  /* ================= LICENSE GENERATOR ================= */
  initLicenseGenerator() {
    const btn = document.getElementById("generateLicense");
    if (!btn) return;

    btn.onclick = () => {
      const gen = () =>
        Math.random().toString(36).substring(2, 5).toUpperCase();

      const key = `ZEM-${gen()}-${gen()}-${gen()}`;

      document.querySelector('[name="license_key"]').value = key;
    };
  }
}

document.addEventListener("DOMContentLoaded", () => new SystemManager());
