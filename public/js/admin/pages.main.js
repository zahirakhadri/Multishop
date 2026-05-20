import ZemAlert from "/public/js/views/zem.alert.js";

class PagesManager {
  constructor() {
    this.page = "home";
    this.data = {};
    this.alert = new ZemAlert();

    this.grid = document.getElementById("pagesGrid");
    this.selector = document.getElementById("pageSelector");

    this.init();
  }

  async init() {
    this.bindSelector();
    await this.load();
  }

  async load() {
    const res = await fetch(`/api/pages/${this.page}`);
    const json = await res.json();

    this.data = json.data || {};
    this.render();
  }

  render() {
    this.grid.innerHTML = `
      <div class="card shadow-sm">
        <div class="card-header d-flex justify-content-between">
          <strong>${this.page.toUpperCase()} PAGE</strong>
          <button class="btn btn-success btn-sm" id="saveBtn">Save</button>
        </div>
        <div class="card-body">
          <div id="fields"></div>
        </div>
      </div>
    `;

    this.fields = document.getElementById("fields");

    this.build();
    document.getElementById("saveBtn").onclick = () => this.submit();
  }

  /* =========================
    BUILD SWITCH
  ========================= */

  build() {
    this.fields.innerHTML = "";

    if (this.page === "home") this.buildHome();
    if (this.page === "about") this.buildAbout();
    if (this.page === "contact") this.buildContact();
    if (this.page === "faq") this.buildFaq();
    if (this.page === "help") this.buildHelp();
  }

  /* =========================
    SECTION
  ========================= */

  section(title, items, builder, key) {
    const box = document.createElement("div");
    box.className = "mb-4";

    box.innerHTML = `
      <div class="card">
        <div class="card-header d-flex justify-content-between">
          <strong>${title}</strong>
          <button class="btn btn-primary btn-sm add">+ Add</button>
        </div>
        <div class="card-body list"></div>
      </div>
    `;

    const list = box.querySelector(".list");

    (items || []).forEach((item) => {
      this.row(list, item, builder);
    });

    box.querySelector(".add").onclick = () => {
      this.row(list, {}, builder);
    };

    this.fields.appendChild(box);
  }

  row(container, data, builder) {
    const row = document.createElement("div");
    row.className = "border p-3 rounded mb-3 bg-light position-relative";

    const wrap = document.createElement("div");
    builder(wrap, data);

    row.appendChild(wrap);

    const remove = document.createElement("button");
    remove.className = "btn btn-danger btn-sm position-absolute";
    remove.style.top = "10px";
    remove.style.right = "10px";
    remove.innerText = "✕";
    remove.onclick = () => row.remove();

    row.appendChild(remove);

    container.appendChild(row);
  }

  /* =========================
    INPUTS
  ========================= */

  input(label, key, val = "") {
    return this.make(`
      <label>${label}</label>
      <input class="form-control" data-key="${key}" value="${val || ""}">
    `);
  }

  textarea(label, key, val = "") {
    return this.make(`
      <label>${label}</label>
      <textarea class="form-control" data-key="${key}" rows="5">${val || ""}</textarea>
    `);
  }

  make(html) {
    const div = document.createElement("div");
    div.className = "form-group";
    div.innerHTML = html;
    return div;
  }

  /* =========================
    IMAGE INPUT (FIXED)
  ========================= */

  image(label, val = "", type = "", key = "image") {
    const el = document.createElement("div");
    el.className = "form-group";

    el.innerHTML = `
      <label>${label}</label>
      <div class="d-flex align-items-center">
        <img src="${val || "/media/defaults/default-mockup-500x500.webp"}"
            class="preview mr-3"
            style="width:80px;height:80px;object-fit:cover">

        <div>
          <input type="file" class="file d-none" data-type="${type}" accept="image/*">
          <button class="btn btn-sm btn-outline-primary pick">Choose</button>
          <div class="small text-muted status"></div>
        </div>
      </div>
      <input type="hidden" data-key="${key}" value="${val || ""}">
    `;

    const file = el.querySelector(".file");
    const pick = el.querySelector(".pick");
    const preview = el.querySelector(".preview");
    const hidden = el.querySelector("[data-key=" + key + "]");
    const status = el.querySelector(".status");

    pick.onclick = () => file.click();

    file.onchange = async () => {
      const f = file.files[0];
      if (!f) return;

      preview.src = URL.createObjectURL(f);
      status.innerText = "Uploading...";

      const fd = new FormData();
      fd.append("csrf", document.querySelector('[name="csrf"]').value);
      fd.append("type", type);
      fd.append("media[]", f);

      const res = await fetch("/api/upload", {
        method: "POST",
        body: fd,
      });

      const json = await res.json();
      const resData = json.data || json;

      if (resData.path) {
        hidden.value = resData.path;
        status.innerText = resData.message ?? "Uploaded ✅";
      } else {
        status.innerText = "Error ❌";
      }
    };

    return el;
  }

  /* =========================
    BUILD PAGES
  ========================= */

  buildHome() {
    this.section("Carousel", this.data.carousel, (c, d) => {
      c.appendChild(this.image("Image", d.image, "slider"));
      c.appendChild(this.input("Title", "title", d.title));
      c.appendChild(this.textarea("Description", "description", d.description));
      c.appendChild(this.input("Button Text", "button_text", d.button_text));
      c.appendChild(this.input("Button Link", "button_link", d.button_link));
    });

    this.section("Featured", this.data.featured, (c, d) => {
      c.appendChild(this.input("Icon", "icon", d.icon));
      c.appendChild(this.input("Title", "title", d.title));
    });

    this.section("Offers", this.data.offers, (c, d) => {
      c.appendChild(this.image("Image", d.image, "slider"));
      c.appendChild(this.input("Title", "title", d.title));
      c.appendChild(this.input("Subtitle", "subtitle", d.subtitle));
      c.appendChild(this.input("Button Text", "button_text", d.button_text));
      c.appendChild(this.input("Button Link", "button_link", d.button_link));
    });

    this.section("Vendors", this.data.vendors, (c, d) => {
      c.appendChild(this.image("Logo", d.image, "avatar"));
    });
  }

  buildAbout() {
    this.fields.appendChild(
      this.image("Story Image", this.data.story_image, "showcase", "story_image"),
    );
    this.fields.appendChild(
      this.input("Title", "story_title", this.data.story_title),
    );
    this.fields.appendChild(
      this.textarea("Text", "story_text", this.data.story_text),
    );

    this.section("Values", this.data.values, (c, d) => {
      c.appendChild(this.input("Icon", "icon", d.icon));
      c.appendChild(this.input("Title", "title", d.title));
    });

    this.section("Team", this.data.team, (c, d) => {
      c.appendChild(this.image("Image", d.image, "avatar"));
      c.appendChild(this.input("Name", "name", d.name));
      c.appendChild(this.input("Role", "role", d.role));
    });

    this.section("Stats", this.data.stats, (c, d) => {
      c.appendChild(this.input("Number", "number", d.number));
      c.appendChild(this.input("Label", "label", d.label));
    });

    this.section("Partners", this.data.partners, (c, d) => {
      c.appendChild(this.image("Logo", d.image, "avatar"));
    });
  }

  buildContact() {
    this.section("Contact Info", this.data.contact_info, (c, d) => {
      c.appendChild(this.input("Icon", "icon", d.icon));
      c.appendChild(this.input("Title", "title", d.title));
      c.appendChild(this.input("Value", "value", d.value));
    });

    this.fields.appendChild(
      this.input("Form Title", "form_title", this.data.form_title),
    );
    this.fields.appendChild(
      this.textarea("Map Embed", "map_embed", this.data.map_embed),
    );
    this.fields.appendChild(
      this.input("Address", "address", this.data.address),
    );
    this.fields.appendChild(this.input("Email", "email", this.data.email));
    this.fields.appendChild(this.input("Phone", "phone", this.data.phone));
  }

  buildFaq() {
    this.section("Categories", this.data.categories, (c, d) => {
      c.appendChild(this.input("Title", "title", d.title));
    });

    this.section("FAQs", this.data.faqs, (c, d) => {
      c.appendChild(this.input("Question", "question", d.question));
      c.appendChild(this.textarea("Answer", "answer", d.answer));
      c.appendChild(this.input("Category", "category", d.category));
    });

    this.section("Quick Help", this.data.quick_help, (c, d) => {
      c.appendChild(this.input("Title", "title", d.title));
      c.appendChild(this.input("Value", "value", d.value));
    });
  }

  buildHelp() {
    this.section("Categories", this.data.categories, (c, d) => {
      c.appendChild(this.input("Title", "title", d.title));
      c.appendChild(this.textarea("Description", "description", d.description));
    });

    this.section("FAQs", this.data.faqs, (c, d) => {
      c.appendChild(this.input("Question", "question", d.question));
      c.appendChild(this.textarea("Answer", "answer", d.answer));
    });

    this.section("Support", this.data.support, (c, d) => {
      c.appendChild(this.input("Icon", "icon", d.icon));
      c.appendChild(this.input("Title", "title", d.title));
      c.appendChild(this.input("Value", "value", d.value));
    });

    this.section("Guides", this.data.guides, (c, d) => {
      c.appendChild(this.input("Title", "title", d.title));
      c.appendChild(this.textarea("Description", "description", d.description));
    });
  }

  /* =========================
    COLLECT + SUBMIT
  ========================= */

  collectSection(section) {
    const rows = section.querySelectorAll(".border");
    const arr = [];

    rows.forEach((row) => {
      const obj = {};

      row.querySelectorAll("[data-key]").forEach((el) => {
        obj[el.dataset.key] = el.value;
      });

      arr.push(obj);
    });

    return arr;
  }

  submit() {
    const fd = new FormData();

    /* =========================
      CSRF
    ========================= */
    fd.append("csrf", document.querySelector('[name="csrf"]').value);

    /* =========================
      SIMPLE FIELDS (NOT ARRAYS)
    ========================= */

    this.fields.querySelectorAll("[data-key]").forEach((el) => {
      if (el.closest(".border")) return; // skip section rows

      const key = el.dataset.key;
      fd.append(key, el.value);
    });

    /* =========================
      SECTION → DB KEY MAP
    ========================= */

    const map = {
      carousel: "carousel",
      featured: "featured",
      offers: "offers",
      vendors: "vendors",
      values: "values",
      team: "team",
      stats: "stats",
      partners: "partners",
      "contact info": "contact_info",
      "quick help": "quick_help",
      categories: "categories",
      faqs: "faqs",
      support: "support",
      guides: "guides",
    };

    const cards = this.fields.querySelectorAll(".card");

    cards.forEach((card) => {
      const titleEl = card.querySelector(".card-header strong");
      if (!titleEl) return;

      const title = titleEl.innerText.toLowerCase().trim();
      const key = map[title];

      if (!key) return;

      const rows = card.querySelectorAll(".border");
      const arr = [];

      rows.forEach((row) => {
        const obj = {};

        row.querySelectorAll("[data-key]").forEach((el) => {
          obj[el.dataset.key] = el.value;
        });

        arr.push(obj);
      });

      fd.append(key, JSON.stringify(arr));
    });

    /* =========================
      SEND
    ========================= */

    fetch(`/api/pages/${this.page}/update`, {
      method: "POST",
      body: fd,
    })
      .then((r) => r.json())
      .then((res) => {
        res.status >= 400
          ? this.alert.error(res.data.error)
          : this.alert.success(res.data.message);
      });
  }

  bindSelector() {
    this.selector.onchange = async (e) => {
      this.page = e.target.value;
      await this.load();
    };
  }
}

document.addEventListener("DOMContentLoaded", () => {
  new PagesManager();
});
