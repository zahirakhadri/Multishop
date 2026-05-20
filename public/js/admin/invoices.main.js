
 import ZemAlert from "/public/js/views/zem.alert.js";

class InvoicesManager {
  constructor() {
    this.invoices = [];
    this.filtered = [];
    this.alert = new ZemAlert();
    this.settings = null;

    this.state = {
      page: 1,
      limit: 9,
      search: "",
      status: "",
    };

    this.grid = document.getElementById("invoicesGrid");
    this.pagination = document.getElementById("invoicesPagination");
    this.filterForm = document.getElementById("invoiceFilterForm");

    this.init();
  }

  /* ================= INIT ================= */

  async init() {
    this.loadSettings();
    await this.fetchInvoices();
    this.bindFilters();
    this.bindForms();
    this.applyFilters();
  }

  /* ================= FETCH ================= */

  async fetchInvoices() {
    const res = await fetch("/api/invoices");
    const data = await res.json();

    this.invoices = data.data || [];
    this.invoices = Array.isArray(this.invoices)
      ? this.invoices
      : Object.values(this.invoices);
  }

  loadSettings() {
    try {
      const stgs = localStorage.getItem("settings");
      this.settings = JSON.parse(stgs || "{}");
    } catch (e) {
      console.error("Settings fetch error", e);
      this.settings = {};
    }
  }

  /* ================= FILTER ================= */

  bindFilters() {
    this.filterForm.addEventListener("submit", (e) => {
      e.preventDefault();

      const f = new FormData(this.filterForm);
      this.state.search = f.get("search") || "";
      this.state.status = f.get("status") || "";

      this.applyFilters();
    });
  }

  applyFilters() {
    const { search, status } = this.state;

    this.filtered = this.invoices.filter((i) => {
      if (
        search &&
        !i.sku.toLowerCase().includes(search.toLowerCase()) &&
        !i.items[0]?.sku?.toLowerCase()?.includes(search.toLowerCase())
      )
        return false;

      if (status && i.status !== status) return false;

      return true;
    });

    this.state.page = 1;

    this.render();
  }

  /* ================= RENDER ================= */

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
          <img src="/media/files/default-mockup-invoice-preview.png" class="palceholder-img" width="300">
        </div>
      </div>`;
      return;
    }

    this.grid.innerHTML = items
      .map(
        (i) => `
        <div class="col-md-4">
          <div class="bg-light p-3 mb-3">

            <div class="d-flex flex-column justify-content-center align-items-center mb-2">
              <div class="d-flex justify-content-between w-100">
                <strong class="mb-2">${i.sku}</strong>
                <p class="text-success">${i.total} ${i.currency}</p>
              </div>
              <div class="d-flex flex-column w-100">
                <div class="mb-2 text-muted small">
                  <i class="fa fa-user"></i>
                  <span class="text-dark">${commun.username(i.customer?.username) || "--"}</span>
                </div>
                <div class="mb-2 text-muted small">
                  <i class="fa fa-shopping-cart"></i>
                  <span class="text-dark">${i.items?.[0]?.sku || "ORD-SKU"}</span>
                </div>
              </div>
            </div>

            <div class="d-flex justify-content-between p-4">

              <button class="btn btn-sm btn-primary viewBtn"
                data-id="${i.id}"
                data-toggle="modal"
                data-target="#viewInvoiceModal">
                <i class="fa fa-eye"></i>
              </button>

              <button class="btn btn-sm btn-info editBtn"
                data-id="${i.id}"
                data-status="${i.status}"
                data-toggle="modal"
                data-target="#editInvoiceModal">
                <i class="fa fa-edit"></i>
              </button>

              <button class="btn btn-sm btn-secondary printBtn"
                data-id="${i.id}">
                <i class="fa fa-print"></i>
              </button>

              <button class="btn btn-sm btn-danger deleteBtn"
                data-id="${i.id}"
                data-sku="${i.sku}"
                data-toggle="modal"
                data-target="#deleteInvoiceModal">
                <i class="fa fa-trash"></i>
              </button>

            </div>

          </div>
        </div>
        `,
      )
      .join("");

    this.initButtons();
  }

  /* ================= PAGINATION ================= */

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

    // PREV
    this.pagination.appendChild(
      create("Prev", this.state.page - 1, this.state.page === 1),
    );

    // NUMBERS
    for (let i = 1; i <= pages; i++) {
      this.pagination.appendChild(create(i, i, false, i === this.state.page));
    }

    // NEXT
    this.pagination.appendChild(
      create("Next", this.state.page + 1, this.state.page === pages),
    );
  }

  /* ================= BUTTONS ================= */

  initButtons() {
    /* VIEW */
    document.querySelectorAll(".viewBtn").forEach((btn) => {
      btn.onclick = async () => {
        const res = await fetch(`/api/invoices/item/${btn.dataset.id}`);
        const data = await res.json();
        const i = data.data;

        if (!i) return;

        const order = i.items?.[0] || {};
        const products = order.items || [];

        invSku.innerText = i.sku;
        invStatus.innerText = i.status;
        invTotal.innerText = i.total + " " + i.currency;
        invCustomer.innerText = order.user?.username || "--";
        invIssued.innerText = i.issued_at || "--";

        invItems.innerHTML = products
          .map(
            (p) => `
            <tr>
              <td>${p.product?.name || "-"}</td>
              <td>${p.quantity || "-"}</td>
              <td>${p.unit_price || "-"} ${p.currency || "MAD"}</td>
            </tr>
            `,
          )
          .join("");
      };
    });

    /* EDIT */
    document.querySelectorAll(".editBtn").forEach((btn) => {
      btn.onclick = () => {
        editInvoiceId.value = btn.dataset.id;
        editInvoiceStatus.value = btn.dataset.status;
      };
    });

    /* DELETE */
    document.querySelectorAll(".deleteBtn").forEach((btn) => {
      btn.onclick = () => {
        deleteInvoiceId.value = btn.dataset.id;
        deleteInvoiceText.innerText = `Delete ${btn.dataset.sku}?`;
      };
    });

    /* PRINT */
    document.addEventListener("click", async (e) => {
      const btn = e.target.closest(".printBtn");
      if (!btn) return;

      try {
        btn.disabled = true;
        btn.innerHTML = "Printing...";

        const res = await fetch(`/api/invoices/item/${btn.dataset.id}`);
        const data = await res.json();
        const i = data.data;

        if (!i) throw new Error("Attempted to print an invalid invoice");

        const orders = i.items || [];
        const products = orders.flatMap((o) => o.items || []);
        const meta = orders[0]?.meta || {};

        const format = (v) => {
          const number = new Intl.NumberFormat("en-US", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          }).format(Number(v || 0));
          return `${number} ${i.currency || "MAD"}`;
        };

        const templateText = await fetch(
          "/public/templates/invoice/invoice.html",
        ).then((r) => r.text());
        const parser = new DOMParser();
        const doc = parser.parseFromString(templateText, "text/html");

        // HEADER
        doc.querySelector(".brand-name").textContent =
          commun.ucase(this.settings.shop.name, null) || "Invoice";
        doc.querySelector("title").textContent = i.sku || "INV-SKU";

        doc.querySelector(".sku").textContent =
          `#${commun.ucase(i.sku) || "INV-SKU"}`;

        doc.querySelector(".date").textContent = i.issued_at || "--";

        doc.querySelector(".status").textContent =
          commun.ucase(i.status) || "--";

        doc.querySelector(".order").textContent =
          `${commun.ucase(orders[0]?.sku) || "ORD-SKU"}`;

        // CUSTOMER
        doc.querySelector(".customer_username").textContent =
          commun.ucase(i.customer?.username) || "--";

        doc.querySelector(".customer_id").textContent =
          "#" + commun.number(i.customer?.id, 4) || "--";

        doc.querySelector(".customer_status").textContent =
          commun.ucase(i.customer?.status) || "--";

        // SHIPPING
        const shippingContainer = doc.querySelector(".shipping");
        if (meta.shipping) {
          Object.entries(meta.shipping).forEach(([k, v]) => {
            const div = doc.createElement("div");
            div.innerHTML = `<span>${commun.ucfirst(k)}</span><span>${commun.ucase(v) || "--"}</span>`;
            shippingContainer.appendChild(div);
          });
        } else {
          shippingContainer.textContent = "No shipping info";
        }

        // PRODUCTS
        const table = doc.querySelector(".table");

        products.forEach((p) => {
          const row = doc.createElement("div");
          row.className = "table-row";

          const metaText = p.meta
            ? Object.entries(p.meta)
                .map(([k, v]) => `${commun.ucfirst(k)}: ${commun.lcase(v)}`)
                .join(" | ")
            : "";

          row.innerHTML = `
        <div>
          <div class="product-name">${p.product?.name || "-"}</div>
          <div class="product-meta">${metaText}</div>
        </div>
        <div>${p.quantity}</div>
        <div>${format(p.unit_price)}</div>
        <div>${format(p.total_price)}</div>
      `;

          table.appendChild(row);
        });

        // SUMMARY
        doc.querySelector(".subtotal").textContent = format(i.subtotal);
        doc.querySelector(".tax").textContent = format(i.tax);
        doc.querySelector(".shipping_fee").textContent = format(
          this.settings.shipping.fee,
        );
        doc.querySelector(".discount").textContent =
          this.settings.discount.fee +
          (this.settings.discount.type === "percentage"
            ? " %"
            : i.currency || " MAD");
        doc.querySelector(".total_value").textContent = format(i.total);

        // FOOTER
        if (this.settings?.shop?.stamp) {
          const img = doc.createElement("img");
          img.src = `/media/images/${this.settings.shop.stamp}?v=${Date.now()}`;
          img.width = 120;
          img.style = "border-radius: 50%;";
          doc.querySelector(".stamp").appendChild(img);
        }

        doc.querySelector(".system").textContent =
          `© ${new Date().getFullYear()} ${this.settings.shop.name}`;

        // PRINT WINDOW
        const win = window.open("", "_blank");
        win.document.write(doc.documentElement.outerHTML);
        win.document.close();

        // detect print close (works for both print or cancel)
        win.onafterprint = () => {
          win.close();
        };

        const wait = setInterval(() => {
          if (win.document.readyState === "complete") {
            clearInterval(wait);
            setTimeout(() => {
              win.focus();
              win.print();
            }, 300);
          }
        }, 100);
      } catch (err) {
        console.error(err);
        alert("Failed to print invoice");
      } finally {
        btn.disabled = false;
        btn.innerHTML = `<i class="fa fa-print"></i>`;
      }
    });
  }

  /* ================= FORMS ================= */

  bindForms() {
    this.submit("deleteInvoiceForm", "/api/invoices/delete");
    this.submit("editInvoiceForm", "/api/invoices/update");
  }

  submit(id, url) {
    document.getElementById(id).addEventListener("submit", async (e) => {
      e.preventDefault();

      let res = await fetch(url, {
        method: "POST",
        body: new FormData(e.target),
      });

      res = await res.json();

      if (res.status >= 400) this.alert.error(res.data.error);
      if (res.status < 400) this.alert.success(res.data.message);

      await this.fetchInvoices();
      this.applyFilters();

      $(`#${id.replace("Form", "Modal")}`).modal("hide");
    });
  }
}

document.addEventListener("DOMContentLoaded", () => new InvoicesManager());
