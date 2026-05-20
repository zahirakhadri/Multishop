import ZemAlert from "/public/js/views/zem.alert.js";

/**
 * CategoriesManager
 * Clean implementation aligned with ProductsManager
 */

class CategoriesManager {
  constructor() {
    this.categories = [];
    this.filtered = [];
    this.alert = new ZemAlert();

    this.state = {
      page: 1,
      limit: 9,
      search: "",
    };

    this.grid = document.getElementById("categoriesGrid");
    this.pagination = document.getElementById("categoriesPagination");
    this.filterForm = document.getElementById("categoriesFilterForm");

    this.init();
  }

  /* =====================================================
    INIT
    ===================================================== */

  async init() {
    await this.fetchCategories();

    this.populateParentSelects();

    this.initImagePreview("createCategoryImage", "createImagePreview");
    this.initImagePreview("editCategoryImage", "editImagePreview");

    this.initMetaBuilder(
      "createMetaContainer",
      "addCreateMeta",
      "createMetaJSON",
    );

    this.initMetaBuilder("editMetaContainer", "addEditMeta", "editMetaJSON");

    this.bindFilters();
    this.bindForms();

    this.applyFilters();
  }

  /* =====================================================
    FETCH
    ===================================================== */

  async fetchCategories() {
    try {
      const res = await fetch("/api/categories");
      const data = await res.json();

      this.categories = data.data || [];
      this.categories = Array.isArray(this.categories) ? this.categories : Object.values(this.categories);
    } catch (err) {
      console.error("Categories fetch error:", err);
      this.categories = [];
    }
  }

  /* =====================================================
    PARENT CATEGORY SELECT
    ===================================================== */

  populateParentSelects() {
    const selects = [
      document.getElementById("createCategoryParent"),
      document.getElementById("editCategoryParent"),
    ];

    selects.forEach((select) => {
      if (!select) return;

      select.innerHTML =
        `<option value="">None</option>` +
        this.categories
          .map((c) => `<option value="${c.id}">${c.name}</option>`)
          .join("");
    });
  }

  /* =====================================================
    FILTERS
    ===================================================== */

  bindFilters() {
    if (!this.filterForm) return;

    this.filterForm.addEventListener("submit", (e) => {
      e.preventDefault();

      const data = new FormData(this.filterForm);

      this.state.search = data.get("search") || "";

      this.applyFilters();
    });
  }

  applyFilters() {
    const search = this.state.search.toLowerCase();

    this.filtered = this.categories.filter((c) => {
      if (search && !c.name.toLowerCase().includes(search)) return false;

      return true;
    });

    this.state.page = 1;

    this.render();
  }

  /* =====================================================
    RENDER
    ===================================================== */

  render() {
    this.renderGrid();
    this.renderPagination();
  }

  renderGrid() {
    const start = (this.state.page - 1) * this.state.limit;
    const end = start + this.state.limit;

    const items = this.filtered.slice(start, end);

    if (!items.length) {
      this.grid.innerHTML = `
      <div class="col-12">
        <div class="bg-light text-center p-5">
          <img src="/media/files/default-mockup-category-preview.png" class="palceholder-img" width="300">
        </div>
      </div>
      `;
      return;
    }

    const parent = (id) => {
      const parent = this.categories.find((c) => c.id === id);
      return parent?.name ?? "None";
    };

    this.grid.innerHTML = items
      .map((c) => {
        return `
        <div class="col-lg-4 col-md-6 pb-1">

          <div class="product-item bg-light mb-4 position-relative">

            <div class="product-img overflow-hidden">

              <span class="badge badge-success position-absolute m-2 p-2" style="top: 0.5rem; left: 0.5rem;">
                ${c.parent ? parent(c.parent) : "SELF"}
              </span>

              <span class="badge badge-info position-absolute m-2 p-2" style="top: 0.5rem; right: 0.5rem;">
                ${c.slug?.toUpperCase() ?? "CAT-SLUG"}
              </span>

              <img class="img-fluid w-100" src="${c.image || "/media/defaults/default-mockup-500x500.webp"}">

            </div>

            <div class="text-center py-4">
              <h6>${c.name}</h6>

              <div class="mt-3 d-flex justify-content-between align-items-center p-2">

                <button
                  class="btn btn-sm btn-outline-primary editBtn"
                  data-id="${c.id}"
                  data-name="${c.name}"
                  data-slug="${c.slug}"
                  data-parent="${c.parent || ""}"
                  data-image="${c.image || ""}"
                  data-meta='${encodeURIComponent(JSON.stringify(c.meta || {}))}'
                  data-toggle="modal"
                  data-target="#editCategoryModal">
                  <i class="fa fa-edit"></i>
                </button>

                <small class="text-muted">
                  Products: ${c.products ?? 0}P
                </small>

                <button
                class="btn btn-sm btn-outline-danger deleteBtn"
                  data-id="${c.id}"
                  data-name="${c.name}"
                  data-toggle="modal"
                  data-target="#deleteCategoryModal">
                  <i class="fa fa-trash"></i>
                </button>

              </div>

            </div>

          </div>

        </div>`;
      })
      .join("");

    this.initEditButtons();
    this.initDeleteButtons();
  }

  /* =====================================================
    PAGINATION
    ===================================================== */

  renderPagination() {
    const pages = Math.ceil(this.filtered.length / this.state.limit);

    this.pagination.innerHTML = "";

    if (pages <= 1) return;

    const create = (label, page, disabled = false, active = false) => {
      const li = document.createElement("li");

      li.className = `page-item ${disabled ? "disabled" : ""} ${active ? "active" : ""}`;
      li.innerHTML = `<a class="page-link">${label}</a>`;

      if (!disabled) {
        li.onclick = () => {
          this.state.page = page;
          this.render();
        };
      }

      return li;
    };

    this.pagination.appendChild(
      create("Prev", this.state.page - 1, this.state.page === 1),
    );

    for (let i = 1; i <= pages; i++) {
      this.pagination.appendChild(create(i, i, false, i === this.state.page));
    }

    this.pagination.appendChild(
      create("Next", this.state.page + 1, this.state.page === pages),
    );
  }

  /* =====================================================
    EDIT
    ===================================================== */

  initEditButtons() {
    document.querySelectorAll(".editBtn").forEach((btn) => {
      btn.onclick = () => {
        editCategoryId.value = btn.dataset.id;
        editCategoryName.value = btn.dataset.name;
        editCategorySlug.value = btn.dataset.slug;
        editCategoryParent.value = btn.dataset.parent;

        /* load meta */

        this.loadMeta(
          "editMetaContainer",
          decodeURIComponent(btn.dataset.meta),
        );

        /* existing image preview */

        this.showExistingImage("editImagePreview", btn.dataset.image);
      };
    });
  }

  /* =====================================================
    DELETE
    ===================================================== */

  initDeleteButtons() {
    document.querySelectorAll(".deleteBtn").forEach((btn) => {
      btn.onclick = () => {
        deleteCategoryId.value = btn.dataset.id;

        deleteCategoryText.innerText = `Delete category "${btn.dataset.name}"?`;
      };
    });
  }

  /* =====================================================
    IMAGE PREVIEW
    ===================================================== */

  initImagePreview(inputId, previewId) {
    const input = document.getElementById(inputId);
    const preview = document.getElementById(previewId);

    if (!input || !preview) return;

    input.addEventListener("change", () => {
      preview.innerHTML = "";

      const files = Array.from(input.files);

      files.forEach((file) => {
        if (!file.type.startsWith("image/")) return;

        const reader = new FileReader();

        reader.onload = (e) => {
          preview.innerHTML += `
          <div class="col-md-3 mb-3">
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
    <div class="col-md-3 mb-3">
    <img src="${image}" class="img-fluid border p-1">
    </div>
    `;
  }

  /* =====================================================
    META
    ===================================================== */

  initMetaBuilder(containerId, btnId, inputId) {
    const container = document.getElementById(containerId);
    const btn = document.getElementById(btnId);
    const input = document.getElementById(inputId);

    if (!container || !btn) return;

    btn.onclick = () => this.addMetaRow(container);

    container.addEventListener("click", (e) => {
      if (e.target.classList.contains("removeMetaRow"))
        e.target.closest(".meta-row").remove();
    });

    container.closest("form").addEventListener("submit", () => {
      const meta = {};

      container.querySelectorAll(".meta-row").forEach((r) => {
        const key = r.querySelector(".meta-key").value;
        const val = r.querySelector(".meta-value").value;

        if (key) meta[key] = val;
      });

      input.value = JSON.stringify(meta);
    });
  }

  addMetaRow(container, key = "", val = "") {
    const row = document.createElement("div");

    row.className = "row mb-2 meta-row";

    row.innerHTML = `

<div class="col-md-5">
<input class="form-control meta-key" value="${key}" placeholder="Key">
</div>

<div class="col-md-5">
<input class="form-control meta-value" value="${val}" placeholder="Value">
</div>

<div class="col-md-2">
<button type="button"
class="btn btn-danger removeMetaRow">
X
</button>
</div>

`;

    container.appendChild(row);
  }

  loadMeta(containerId, meta) {
    const container = document.getElementById(containerId);

    container.innerHTML = "";

    let obj = {};

    try {
      meta = decodeURIComponent(meta);
      obj = JSON.parse(meta);
    } catch (e) {
      console.warn("Invalid meta JSON", meta);
    }

    Object.entries(obj).forEach(([k, v]) => {
      this.addMetaRow(container, k, v);
    });
  }

  /* =====================================================
    FORMS
    ===================================================== */

  bindForms() {
    this.submit("createCategoryForm", "/api/categories/create");
    this.submit("editCategoryForm", "/api/categories/update");
    this.submit("deleteCategoryForm", "/api/categories/delete");
  }

  submit(formId, url) {
    const form = document.getElementById(formId);

    if (!form) return;

    form.addEventListener("submit", async (e) => {
      e.preventDefault();

      const formData = new FormData(form);

      try {
        const res = await fetch(url, {
          method: "POST",
          body: formData,
        });

        const serv = await res.json();
        const { status, data } = serv;

        if (status >= 400) {
          this.alert.error(data.error);
        }
        if (status >= 200 && status < 400) {
          this.alert.success(data.message);
        }

        await this.fetchCategories();

        this.populateParentSelects();

        this.applyFilters();

        form.reset();

        $(`#${formId.replace("Form", "Modal")}`).modal("hide");
      } catch (err) {
        console.error("Submit error", err);
      }
    });
  }
}

/* ===================================================== */

document.addEventListener("DOMContentLoaded", () => {
  new CategoriesManager();
});
