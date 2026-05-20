import ZemAlert from "/public/js/views/zem.alert.js";

class SettingsManager {
  constructor() {
    this.settings = {};
    this.alert = new ZemAlert();

    this.grid = document.getElementById("settingsGrid");

    this.init();
  }

  async init() {
    await this.fetchSettings();

    this.initExtraBuilder();
    this.initImagePreview("shopLogoInput", "shopLogoPreview");
    this.initImagePreview("shopStampInput", "shopStampPreview");

    this.bindForms();
    this.bindModalReload();

    this.render();
  }

  /* ================= FETCH ================= */

  async fetchSettings() {
    try {
      const res = await fetch("/api/settings");
      const data = await res.json();

      this.settings = data.data?.[0] || {};
    } catch (e) {
      console.error("Settings fetch error", e);
      this.settings = {};
    }
  }

  /* ================= RENDER ================= */

  render() {
    const s = this.settings;

    this.grid.innerHTML = `
      <div class="col-md-6 pb-3">
        <div class="bg-light p-3 d-flex flex-column">
          <h6 class="mb-4">Shop Information</h6>

          <hr>

          <div class="d-flex flex-wrap justify-content-between align-items-center">

            <span class="group">
              <i class="fa fa-shopping-cart mr-1"></i>
              <small>${s.shop_name || "-"}</small>
            </span>
            
            <span class="group">
              <i class="fa fa-envelope mr-1"></i>
              <small>${s.shop_email || "-"}</small>
            </span>
            
            <span class="group">
              <i class="fa fa-phone mr-1"></i>
              <small>${s.shop_phone || "-"}</small>
            </span>
          </div>

          <hr>

          <button class="btn btn-sm btn-primary ml-auto" data-toggle="modal" data-target="#shopModal">Edit</button>
        </div>
      </div>

      <div class="col-md-6 pb-3">
        <div class="bg-light p-3 d-flex flex-column">
          <h6 class="mb-4">Localization</h6>

          <hr>

          <div class="d-flex flex-wrap justify-content-between align-items-center">

            <span class="group">
              <i class="fa fa-globe mr-1"></i>
              <small>${s.shop_currency || "-"} / ${s.shop_language || "-"}</small>
            </span>

          </div>

          <hr>

          <button class="btn btn-sm btn-primary ml-auto" data-toggle="modal" data-target="#localizationModal">Edit</button>
        </div>
      </div>

      <div class="col-md-6 pb-3">
        <div class="bg-light p-3 d-flex flex-column">
          <h6 class="mb-4">Social Media</h6>

          <hr>

          <div class="d-flex flex-wrap justify-content-between align-items-center">

            <span class="group">
              <i class="fa-brands fa-whatsapp"></i>
              <small>Whatsapp ${s.social_whatsapp ? 'ON' : 'OFF'}</small>
            </span>

            <span class="group">
              <i class="fa-brands fa-telegram"></i>
              <small class="overflow-hidden">Telegram ${s.social_telegram ? 'ON' : 'OFF'}</small>
            </span>

            <span class="group">
              <i class="fa-brands fa-facebook"></i>
              <small class="overflow-hidden">Facebook ${s.social_facebook ? 'ON' : 'OFF'}</small>
            </span>

            <span class="group">
              <i class="fa-brands fa-instagram"></i>
              <small class="overflow-hidden">Instagram ${s.social_instagram ? 'ON' : 'OFF'}</small>
            </span>
          
            <span class="group">
              <i class="fa-brands fa-linkedin-in"></i>
              <small class="overflow-hidden">LinkedIn ${s.social_linkedin ? 'ON' : 'OFF'}</small>
            </span>

          </div>

          <hr>

          <button class="btn btn-sm btn-primary ml-auto" data-toggle="modal" data-target="#socialModal">Edit</button>
        </div>
      </div>

      <div class="col-md-6 pb-3">
        <div class="bg-light p-3 d-flex flex-column">
          <h6 class="mb-2">Basic Settings</h6>

          <hr>

          <div class="d-flex flex-wrap justify-content-between align-items-center">

            <span class="group">
              <i class="fa fa-calculator mr-1"></i>
              <small class="overflow-hidden">${s.stg_tax_fee ?? 0}${s.stg_tax_included ? " - ON" : " - OFF"}</small>
            </span>
            
            <span class="group">
              <i class="fa fa-truck mr-1"></i>
              <small class="overflow-hidden">${s.stg_shipping_fee ?? 0}${s.stg_shipping_included ? " - ON" : " - OFF"}</small>
            </span>

            <span class="group">
              <i class="fa fa-percent mr-1"></i>
              <small class="overflow-hidden">${s.stg_discount_fee ?? 0}${s.stg_discount_type === "percentage" ? "%" : s.shop_currency}</small>
            </span>

            <span class="group">
              <i class="fa fa-credit-card mr-1"></i>
              <small class="overflow-hidden">${s.stg_payment_method}</small>
            </span>

          </div>

          <hr>
          
          <button class="btn btn-sm btn-primary ml-auto" data-toggle="modal" data-target="#basicModal">Edit</button>
        </div>
      </div>

      <div class="col-md-12 pb-3">
        <div class="bg-light p-3 d-flex flex-column">
          <h6 class="mb-4">Extra Settings</h6>

          <hr>

          <div class="d-flex flex-wrap justify-content-between align-items-center">

            <span class="group">
              <i class="fa fa-code mr-1"></i>
              <small>Custom Data</small>
            </span>

          </div>

          <hr>

          <button class="btn btn-sm btn-primary ml-auto" data-toggle="modal" data-target="#extraModal">Edit</button>
        </div>
      </div>
    `;

    this.fillForms();
  }

  /* ================= FILL ================= */

  fillForms() {
    const s = this.settings;

    Object.keys(s).forEach((key) => {
      document.querySelectorAll(`[name="${key}"]`).forEach((input) => {
        if (!input) return;

        const val = s[key] ?? "";

        if (input.tagName === "SELECT") {
          input.value = String(val);
        } else if (input.type !== "file") {
          input.value = val;
        }
      });
    });

    this.showExistingImage("shopLogoPreview", s.shop_logo);
    this.showExistingImage("shopStampPreview", s.shop_stamp);

    this.loadExtraBuilder(s.stg_extra);
  }

  /* ================= MODAL FIX ================= */

  bindModalReload() {
    [
      "#shopModal",
      "#localizationModal",
      "#socialModal",
      "#basicModal",
      "#extraModal",
    ].forEach((id) => {
      $(id).on("show.bs.modal", () => this.fillForms());
    });
  }

  /* ================= EXTRA BUILDER ================= */

  initExtraBuilder() {
    const btn = document.getElementById("addExtraField");
    if (!btn) return;

    btn.onclick = () => this.addExtraField();
  }

  loadExtraBuilder(json) {
    const container = document.getElementById("extraContainer");
    if (!container) return;

    container.innerHTML = "";

    let obj = {};

    try {
      if (json && json !== "null") {
        obj = typeof json === "string" ? JSON.parse(json) : json;
      }
    } catch (e) {
      console.warn("Invalid JSON:", json);
    }

    if (!Object.keys(obj).length) {
      this.addExtraField();
      return;
    }

    Object.entries(obj).forEach(([k, v]) => {
      this.addExtraField(k, v);
    });
  }

  addExtraField(key = "", value = "") {
    const row = document.createElement("div");

    row.className = "row mb-2 extra-row";

    row.innerHTML = `
      <div class="col-md-5">
        <input class="form-control extra-key" value="${key}" placeholder="Key">
      </div>

      <div class="col-md-5">
        <input class="form-control extra-value" value="${value}" placeholder="Value">
      </div>

      <div class="col-md-2">
        <button type="button" class="btn btn-danger removeExtra">X</button>
      </div>
    `;

    row.querySelector(".removeExtra").onclick = () => row.remove();

    document.getElementById("extraContainer").appendChild(row);
  }

  /* ================= FORMS ================= */

  bindForms() {
    [
      "shopForm",
      "localizationForm",
      "socialForm",
      "basicForm",
      "extraForm",
    ].forEach((id) => this.submit(id));
  }

  submit(formId) {
    const form = document.getElementById(formId);
    if (!form) return;

    form.addEventListener("submit", async (e) => {
      e.preventDefault();

      const formData = new FormData(form);
      formData.set("id", this.settings.id || 1);

      if (formId === "extraForm") {
        const obj = {};

        document.querySelectorAll(".extra-row").forEach((r) => {
          const k = r.querySelector(".extra-key").value;
          const v = r.querySelector(".extra-value").value;

          if (k) obj[k] = v;
        });

        formData.set("stg_extra", JSON.stringify(obj));
      }

      try {
        const res = await fetch("/api/settings/update", {
          method: "POST",
          body: formData,
        });

        const serv = await res.json();

        if (serv.status >= 400) this.alert.error(serv.data.error);
        else this.alert.success(serv.data.message);

        await this.fetchSettings();
        this.render();

        $(`#${formId.replace("Form", "Modal")}`).modal("hide");
      } catch (err) {
        console.error("Submit error", err);
      }
    });
  }

  /* ================= IMAGES ================= */

  initImagePreview(inputId, previewId) {
    const input = document.getElementById(inputId);
    const preview = document.getElementById(previewId);

    if (!input || !preview) return;

    input.addEventListener("change", () => {
      preview.innerHTML = "";

      [...input.files].forEach((file) => {
        if (!file.type.startsWith("image/")) return;

        const reader = new FileReader();

        reader.onload = (e) => {
          preview.innerHTML += `
            <div class="col-md-4 mb-2">
              <img src="${e.target.result}" class="img-fluid border p-1">
            </div>
          `;
        };

        reader.readAsDataURL(file);
      });
    });
  }

  showExistingImage(previewId, image) {
    const preview = document.getElementById(previewId);
    if (!preview) return;

    preview.innerHTML = "";

    if (!image) return;

    preview.innerHTML = `
      <div class="col-md-4 mb-2">
        <img src="/media/images/${image}?v=${Date.now()}" class="img-fluid border p-1">
      </div>
    `;
  }
}

document.addEventListener("DOMContentLoaded", () => {
  new SettingsManager();
});
