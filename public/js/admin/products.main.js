import ZemAlert from "/public/js/views/zem.alert.js";

/**
 * ProductsManager
 * Clean implementation for products CRUD UI
 */

class ProductsManager {
  constructor() {
    this.products = [];
    this.categories = [];
    this.filtered = [];
    this.alert = new ZemAlert();
    this.settings = {};

    this.state = {
      page: 1,
      limit: 9,
      search: "",
      status: "",
      stock: "",
    };

    this.grid = document.getElementById("productsGrid");
    this.pagination = document.getElementById("productsPagination");
    this.filterForm = document.getElementById("productsFilterForm");
    this.init();
  }

  /* =====================================================
INIT
===================================================== */

  async init() {
    this.loadSettings();
    await this.fetchCategories();
    await this.fetchProducts();

    this.initImagePreview("createProductMedia", "createMediaPreview");
    this.initImagePreview("editProductMedia", "editMediaPreview");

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

  async fetchProducts() {
    try {
      const res = await fetch("/api/products");
      const data = await res.json();

      this.products = data.data || [];
      this.products = Array.isArray(this.products)
        ? this.products
        : Object.values(this.products);
    } catch (e) {
      console.error("Products fetch error", e);
    }
  }

  async fetchCategories() {
    try {
      const res = await fetch("/api/categories");
      const data = await res.json();

      this.categories = data.data || [];

      this.populateCategorySelects();
    } catch (e) {
      console.error("Categories fetch error", e);
    }
  }

  loadSettings() {
    const raw = localStorage.getItem("settings");
    if (!raw) return {};

    try {
      const parsed = JSON.parse(raw);
      this.settings = parsed || {};
      return parsed;
    } catch {
      return {};
    }
  }

  /* =====================================================
CATEGORY SELECTS
===================================================== */

  populateCategorySelects() {
    const selects = [
      document.getElementById("createProductCategory"),
      document.getElementById("editProductCategory"),
    ];

    selects.forEach((select) => {
      if (!select) return;

      select.innerHTML = this.categories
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
      this.state.status = data.get("status") || "";
      this.state.stock = data.get("stock") || "";

      this.applyFilters();
    });
  }

  applyFilters() {
    const { search, status, stock } = this.state;

    this.filtered = this.products.filter((p) => {
      const threshold = p.meta?.low_stock ?? 10;

      if (search && !p.name.toLowerCase().includes(search.toLowerCase()))
        return false;

      if (status && p.status !== status) return false;

      // LOW STOCK
      if (stock === "low" && p.stock > threshold) return false;

      // OUT OF STOCK
      if (stock === "out" && p.stock > 0) return false;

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
          <img src="/media/files/default-mockup-product-preview.png" class="palceholder-img" width="300">
        </div>
      </div>
      `;

      return;
    }

    this.grid.innerHTML = items
      .map((p) => {
        const img = p.media?.[0] ?? null;
        const image =
          img && !img.startsWith("default")
            ? `/media/images/${img}`
            : "/media/defaults/default-mockup-500x500.webp";

        const price =
          p.sale_price && Number(p.sale_price)
            ? `<del>${p.base_price} ${this.settings.shop.currency}</del> <strong>${p.sale_price} ${this.settings.shop.currency}</strong>`
            : `${p.base_price} ${this.settings.shop.currency}`;

        const status = (() => {
          switch (p.status) {
            case "active":
              return "success";
            case "draft":
              return "warning";
            case "hidden":
              return "danger";
            default:
              return "secondary";
          }
        })();

        return `

        <div class="col-lg-4 col-md-6 pb-1">

          <div class="product-item bg-light mb-4 position-relative">

          
            <div class="product-img overflow-hidden">
              <span class="badge badge-${status} position-absolute m-2 p-2" style="top: 0.5rem; left: 0.5rem;">
                ${p.status}
              </span>

              <span class="badge badge-info position-absolute m-2 p-2" style="top: 0.5rem; right: 0.5rem;">
                CAT: ${commun.ucwords(p.category.name ?? "N/A")}
              </span>

              <img class="img-fluid" src="${image}">
            </div>

            <div class="text-center py-4">

              <h6>${p.name}</h6>
              <div class="text-muted mb-2">${price}</div>

              <div class="mt-3 d-flex justify-content-between align-items-center p-2">

                <button
                  class="btn btn-sm btn-outline-primary mx-1 editBtn"
                  data-id="${p.id}"
                  data-name="${p.name}"
                  data-slug="${p.slug}"
                  data-category="${p.category.id}"
                  data-base="${p.base_price}"
                  data-sale="${p.sale_price || ""}"
                  data-stock="${p.stock}"
                  data-status="${p.status}"
                  data-meta='${encodeURIComponent(JSON.stringify(p.meta || {}))}'
                  data-media='${encodeURIComponent(JSON.stringify(p.media || []))}'
                  data-toggle="modal"
                  data-target="#editProductModal">
                  <i class="fa fa-edit"></i>
                </button>

                <small class="d-felx align-items-center justify-content-center m-2">
                  Slug: ${p.slug.toUpperCase() || "N/A"}
                </small>

                <button
                  class="btn btn-sm btn-outline-danger mx-1 deleteBtn"
                  data-id="${p.id}"
                  data-name="${p.name}"
                  data-toggle="modal"
                  data-target="#deleteProductModal">
                  <i class="fa fa-trash"></i>
                </button>

              </div>

            </div>

          </div>

        </div>
        `;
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
        editProductId.value = btn.dataset.id;
        editProductName.value = btn.dataset.name;
        editProductSlug.value = btn.dataset.slug;
        editProductCategory.value = btn.dataset.category;
        editProductBasePrice.value = btn.dataset.base;
        editProductSalePrice.value = btn.dataset.sale;
        editProductStock.value = btn.dataset.stock;
        editProductStatus.value = btn.dataset.status;

        /* meta */

        this.loadMeta(
          "editMetaContainer",
          decodeURIComponent(btn.dataset.meta),
        );

        /* images */

        this.loadImages(
          "editMediaPreview",
          decodeURIComponent(btn.dataset.media),
        );
      };
    });
  }

  /* =====================================================
    DELETE
    ===================================================== */

  initDeleteButtons() {
    document.querySelectorAll(".deleteBtn").forEach((btn) => {
      btn.onclick = () => {
        deleteProductId.value = btn.dataset.id;

        deleteProductText.innerText = `Delete product "${btn.dataset.name}"?`;
      };
    });
  }

  /* =====================================================
    IMAGES
    ===================================================== */

  initImagePreview(inputId, previewId) {
    const input = document.getElementById(inputId);
    const preview = document.getElementById(previewId);

    if (!input) return;

    input.addEventListener("change", () => {
      preview.innerHTML = "";

      [...input.files].forEach((file) => {
        const reader = new FileReader();

        reader.onload = (e) => {
          preview.innerHTML += `
          <div class="col-md-3 mb-3">
          <img src="${e.target.result}" class="img-fluid">
          </div>
          `;
        };

        reader.readAsDataURL(file);
      });
    });
  }

  loadImages(previewId, media) {
    const preview = document.getElementById(previewId);

    preview.innerHTML = "";

    try {
      const images = JSON.parse(media);

      images.forEach((img) => {
        preview.innerHTML += `
        <div class="col-md-3 mb-3">
        <img src="/media/images/${img}" class="img-fluid">
        </div>
        `;
      });
    } catch (e) {}
  }

  /* =====================================================
    META
    ===================================================== */

  initMetaBuilder(containerId, btnId, inputId) {
    const container = document.getElementById(containerId);
    const btn = document.getElementById(btnId);
    const input = document.getElementById(inputId);

    if (!container || !btn) return;

    this.addMetaRow(container, "low_stock", 10, true);
    this.addMetaRow(container, "min_threads", 1, true);
    btn.onclick = () => this.addMetaRow(container);

    container.addEventListener("click", (e) => {
      if (e.target.classList.contains("removeMetaRow"))
        e.target.closest(".meta-row").remove();
    });

    container.closest("form").addEventListener("submit", () => {
      const meta = {};

      container.querySelectorAll(".meta-row").forEach((r) => {
        const key = r.querySelector(".meta-key").value ?? null;
        const val = r.querySelector(".meta-value").value ?? "NOT SET";

        if (key) meta[key] = val;
      });

      input.value = JSON.stringify(meta);
    });
  }

  addMetaRow(container, key = "", val = "", disabled = false) {
    const row = document.createElement("div");

    row.className = "row mb-2 meta-row";

    row.innerHTML = `
    <div class="col-md-5">
      <input class="form-control meta-key" value="${key}" placeholder="Key" ${disabled ? "disabled" : ""}>
    </div>

    <div class="col-md-5">
      <input class="form-control meta-value" value="${val}" placeholder="Value">
    </div>

    <div class="col-md-2">
      <button type="button" ${disabled ? "disabled" : ""}
        class="btn btn-danger removeMetaRow">
        <i class="fa fa-times"></i>
      </button>
    </div>`;

    container.appendChild(row);
  }

  loadMeta(containerId, meta) {
    const container = document.getElementById(containerId);
    container.innerHTML = "";

    /* Normalize meta */

    let obj = {};

    try {
      // if meta is encoded string from dataset
      if (typeof meta === "string") {
        meta = decodeURIComponent(meta);

        // parse JSON string safely
        obj = JSON.parse(meta);
      } else if (typeof meta === "object" && meta !== null) {
        obj = meta;
      }
    } catch (e) {
      console.warn("Invalid meta JSON:", meta);

      obj = {};
    }

    /* Build rows */

    Object.entries(obj).forEach(([key, value]) => {
      let disabled = false;
      if (this.settings?.permissions?.fields?.includes(key)) disabled = true;

      this.addMetaRow(container, key, value, disabled);
    });
  }

  /* =====================================================
    FORMS
    ===================================================== */

  bindForms() {
    this.submit("createProductForm", "/api/products/create");
    this.submit("editProductForm", "/api/products/update");
    this.submit("deleteProductForm", "/api/products/delete");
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

        await this.fetchProducts();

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
  new ProductsManager();
});
