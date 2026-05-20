import ZemAlert from "/public/js/views/zem.alert.js";

/**
 * @class OrdersManager
 * @description CRUD for Orders
 * @author Zem Team
 * @version 3.2.7
 * @requires ZemAlert
 */
class OrdersManager {
  constructor() {
    this.orders = [];
    this.filtered = [];
    this.alert = new ZemAlert();
    this.settings = {};

    this.state = {
      page: 1,
      limit: 9,
      search: "",
      status: "",
    };

    this.grid = document.getElementById("ordersGrid");
    this.pagination = document.getElementById("ordersPagination");
    this.filterForm = document.getElementById("ordersFilterForm");

    this.init();
  }

  /* =====================================================
  INIT
  ===================================================== */

  async init() {
    this.settings = this.loadSettings();
    await this.fetchOrders();

    this.bindFilters();
    this.bindForms();

    this.applyFilters();
  }

  /* =====================================================
  FETCH
  ===================================================== */

  async fetchOrders() {
    try {
      const res = await fetch("/api/orders");
      const data = await res.json();

      this.orders = data.data || [];
      this.orders = Array.isArray(this.orders)
        ? this.orders
        : Object.values(this.orders);

      // TODO: delete this debug console
      console.log(this.orders);
    } catch (e) {
      console.error("Orders fetch error", e);
    }
  }

  loadSettings() {
    const raw = localStorage.getItem("settings");
    if (!raw) return {};

    try {
      return JSON.parse(raw);
    } catch {
      return {};
    }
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

      this.applyFilters();
    });
  }

  applyFilters() {
    const { search, status } = this.state;

    this.filtered = this.orders.filter((o) => {
      const sku = o.sku?.toLowerCase() || "";
      const username = o.user?.username?.toLowerCase() || "";

      if (search) {
        const q = search.toLowerCase();

        if (!sku.includes(q) && !username.includes(q)) return false;
      }

      if (status && o.status !== status) return false;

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
          <img src="/media/files/default-mockup-order-preview.png" class="palceholder-img" width="300">
        </div>
      </div>`;
      return;
    }

    this.grid.innerHTML = items
      .map((o) => {
        const badge =
          {
            pending: "dark",
            confirmed: "info",
            completed: "success",
            shipped: "success",
            paid: "success",
            returned: "warning text-dark",
            canceled: "danger",
          }[o.status] || "secondary";

        const label = {
          pending: "<i class='fa fa-clock'></i> Pending",
          confirmed: "<i class='fa fa-check'></i> Confirmed",
          completed: "<i class='fa fa-check'></i> Completed",
          shipped: "<i class='fa fa-truck'></i> Shipped",
          paid: "<i class='fa fa-check'></i> Paid",
          returned: "<i class='fa fa-times'></i> Returned",
          canceled: "<i class='fa fa-times'></i> Canceled",
        }[o.status];

        return `
        <div class="col-lg-4 col-md-6 pb-1">

          <div class="product-item bg-light mb-4">

            <div class="p-3">

              <div class="d-flex justify-content-between align-items-center mb-2">

                <strong>${o.sku}</strong>

                <span class="badge badge-${badge} px-3 py-2 text-uppercase text-white">
                  ${label}
                </span>

              </div>

              <div class="mb-2 text-muted small">
                <i class="fa fa-clock"></i> ${commun.formatDate(o.created_at) || "--"}
              </div>

              <div class="mb-2 text-muted small">
                <i class="fa fa-user"></i>
                ${commun.username(o.user?.username || "--")}
              </div>

              <div class="mb-2 text-muted small">
                <i class="fa fa-money-bill-wave"></i>
                ${o.amount} ${o.currency}
              </div>

              <hr>

              <div class="d-flex justify-content-between align-items-center">

              <!-- VIEW -->
              <button
                class="btn btn-sm btn-outline-primary viewBtn"
                data-sku="${o.sku}"
                data-user="${o.user?.username || "--"}"
                data-status="${o.status}"
                data-amount="${o.amount}"
                data-currency="${o.currency}"
                data-date="${o.created_at}"
                data-items='${encodeURIComponent(JSON.stringify(o.items || []))}'
                data-shipping='${encodeURIComponent(JSON.stringify(o.meta?.shipping || []))}'
                data-toggle="modal"
                data-target="#viewOrderModal">
                <i class="fa fa-eye"></i>
              </button>

              <!-- UPDATE -->
              <button
                class="btn btn-sm btn-outline-warning statusBtn"
                data-id="${o.id}"
                data-sku="${o.sku}"
                data-user="${o.user?.username || "--"}"
                data-status="${o.status}"
                data-amount="${o.amount}"
                data-currency="${o.currency}"
                data-date="${o.created_at}"
                data-toggle="modal"
                data-target="#updateOrderModal">
                <i class="fa fa-sync"></i>
              </button>

              <!-- DELETE -->
              <button
                class="btn btn-sm btn-outline-danger deleteBtn"
                data-id="${o.id}"
                data-sku="${o.sku}"
                data-toggle="modal"
                data-target="#deleteOrderModal">
                <i class="fa fa-trash"></i>
              </button>

              </div>

            </div>

          </div>

        </div>
        `;
      })
      .join("");

    this.initViewButtons();
    this.initDeleteButtons();
    this.initStatusButtons();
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
  VIEW
  ===================================================== */

  initViewButtons() {
    document.querySelectorAll(".viewBtn").forEach((btn) => {
      btn.onclick = () => {
        orderSku.innerText = btn.dataset.sku;
        orderCustomer.innerText = btn.dataset.user;
        orderStatus.innerText = btn.dataset.status;
        orderAmount.innerText = btn.dataset.amount + " " + btn.dataset.currency;
        orderDate.innerText = btn.dataset.date;

        const items = JSON.parse(decodeURIComponent(btn.dataset.items));
        orderItems.innerHTML = items
          .map((i) => `
            <div class="card border-0 shadow-sm mb-3 rounded-3">
              <div class="card-body d-md-flex justify-content-between align-items-start gap-3">
                
                <!-- LEFT -->
                <div class="d-flex gap-3 align-items-start">

                  <!-- Product Image -->
                  <div class="rounded overflow-hidden border" style="width:60px; height:60px; max-height: 60px; max-width: 60px;">
                    <img 
                      src="${i.product?.media?.[0] ? "/media/images/" + i.product?.media?.[0] : "/media/defaults/default-mockup-500x500.webp"}"
                      class="w-100 h-100 object-fit-cover"
                    />
                  </div>

                  <!-- Info -->
                  <div class="d-flex flex-column ml-2">
                    <a 
                      class="fw-semibold text-decoration-none text-dark mb-1"
                      href="/shop/product/${i.product?.slug || "prd-slug"}" 
                      target="_blank"
                    >
                      ${i.product?.name || "--"}
                    </a>

                    <!-- Meta badges -->
                    <div class="d-flex flex-wrap gap-1 mt-1">
                      ${Object.entries(i?.meta || {})
                        .map(
                          ([key, value], i) => `
                            <span class="badge bg-light text-dark border mr-2 mb-1">
                              ${commun.ucfirst(key)}: ${value}
                            </span>`,
                        )
                        .join("")}
                    </div>
                  </div>
                </div>

                <!-- RIGHT -->
                <div class="d-flex flex-column align-items-end mt-2">
                  <div class="fw-bold text-dark">
                    ${i.total_price} ${this.settings.shop.currency}
                  </div>
                  <small class="text-muted">
                    ${i.quantity} × ${i.unit_price} ${this.settings.shop.currency}
                  </small>
                </div>

              </div>
            </div>
          `,
          )
          .join("");

        const shipping = JSON.parse(
          decodeURIComponent(btn.dataset.shipping) || "{}",
        );
        orderShipping.innerHTML = `
          <div class="d-block d-md-flex" style="gap: 1rem;">

            <div class="d-flex flex-column mb-2">
              <small>Client</small>
              <strong>${shipping.name || "--"}</strong>
            </div>

            <div class="d-flex flex-column mb-2">
              <small>Phone</small>
              <strong>${shipping.phone || "--"}</strong>
            </div>

            <div class="d-flex flex-column mb-2">
              <small>Country</small>
              <strong>${shipping.country || "--"}</strong>
            </div>

            <div class="d-flex flex-column mb-2">
              <small>City</small>
              <strong>${shipping.city || "--"}</strong>
            </div>

            <div class="d-flex flex-column">
              <small>Address</small>
              <strong>${shipping.address || "--"}</strong>
            </div>

          </div>`;
      };
    });
  }

  /* =====================================================
  DELETE
  ===================================================== */

  initDeleteButtons() {
    document.querySelectorAll(".deleteBtn").forEach((btn) => {
      btn.onclick = () => {
        deleteOrderId.value = btn.dataset.id;
        deleteOrderText.innerText = `Delete order ${btn.dataset.sku}?`;
      };
    });
  }

  /* =====================================================
  STATUS MODAL
  ===================================================== */

  initStatusButtons() {
    document.querySelectorAll(".statusBtn").forEach((btn) => {
      btn.onclick = () => {
        updateOrderId.value = btn.dataset.id;

        updateOrderSku.innerText = btn.dataset.sku;
        updateOrderCustomer.innerText = btn.dataset.user;
        updateOrderAmount.innerText =
          btn.dataset.amount + " " + btn.dataset.currency;

        updateOrderStatus.value = btn.dataset.status;
      };
    });
  }

  /* =====================================================
  FORMS
  ===================================================== */

  bindForms() {
    this.submit("deleteOrderForm", "/api/orders/delete");
    this.submit("updateOrderForm", "/api/orders/update");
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

        if (status >= 400) this.alert.error(data.error);
        if (status >= 200 && status < 400) this.alert.success(data.message);

        await this.fetchOrders();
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
  new OrdersManager();
});
