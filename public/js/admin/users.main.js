import ZemAlert from "/public/js/views/zem.alert.js";

/**
 * UsersManager
 * Clean implementation aligned with ProductsManager
 */

class UsersManager {
  constructor() {
    this.users = [];
    this.filtered = [];
    this.alert = new ZemAlert();

    this.state = {
      page: 1,
      limit: 9,
      search: "",
      role: "",
      status: "",
    };

    this.grid = document.getElementById("usersGrid");
    this.pagination = document.getElementById("usersPagination");
    this.filterForm = document.getElementById("usersFilterForm");

    this.init();
  }

  /* =====================================================
INIT
===================================================== */

  async init() {
    await this.fetchUsers();

    this.bindFilters();
    this.bindForms();

    this.applyFilters();
  }

  /* =====================================================
FETCH
===================================================== */

  async fetchUsers() {
    try {
      const res = await fetch("/api/users");
      const data = await res.json();

      this.users = data.data || [];
      this.users = Array.isArray(this.users)
        ? this.users
        : Object.values(this.users);
    } catch (e) {
      console.error("Users fetch error", e);
      this.users = [];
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
      this.state.role = data.get("role") || "";
      this.state.status = data.get("status") || "";

      this.applyFilters();
    });
  }

  applyFilters() {
    const { search, role, status } = this.state;

    this.filtered = this.users.filter((u) => {
      if (search && !u.username.toLowerCase().includes(search.toLowerCase()))
        return false;

      if (role && u.role !== role) return false;

      if (status && u.status !== status) return false;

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
          <img src="/media/files/default-mockup-user-preview.png" class="palceholder-img" width="300">
        </div>
      </div>
      `;

      return;
    }

    this.grid.innerHTML = items
      .map((u) => {
        const icon = u.role === "client" ? "fa-user" : "fa-user-tie";
        const status = u.status === "on" ? "success" : "secondary";
        const meta = u.meta ?? {};

        return `
        <div class="col-lg-4 col-md-6 pb-1">

          <div class="product-item bg-light mb-4">

            <div class="p-4">
              <div class="d-flex justify-content-between align-items-center">
                <i class="fa ${icon} fa-3x text-primary"></i>
                <span class="badge badge-${status} p-2">${u.status.toUpperCase() || "OFF"}</span>
              </div>

              <div class="mt-3">
                <h6 class="text-center w-100">${this.username(u.username)}</h6>

                <div class="mt-4 d-felx">
                  <div class="mb-2 text-muted small">
                    <i class="fa fa-user"></i>
                    <span class="mx-2 text-uppercase">${u.role}</span>
                  </div>
                  <div class="mb-2 text-muted small">
                    <i class="fa fa-user-tie"></i>
                    <span class="mx-2 text-uppercase">${meta.architect || "N/A"}</span>
                  </div>
                </div>

              </div>

              <hr />

              <div class="mt-3 d-flex justify-content-between align-items-center">

                <button
                  class="btn btn-sm btn-outline-primary editBtn"
                  data-id="${u.id}"
                  data-username="${u.username}"
                  data-role="${u.role}"
                  data-status="${u.status}"
                  data-toggle="modal"
                  data-target="#editUserModal">
                  <i class="fa fa-edit"></i>
                </button>

                <button
                  class="btn btn-sm btn-outline-danger deleteBtn"
                  data-id="${u.id}"
                  data-username="${u.username}"
                  data-toggle="modal"
                  data-target="#deleteUserModal">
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
        editUserId.value = btn.dataset.id;
        editUsername.value = btn.dataset.username;
        editRole.value = btn.dataset.role;
        editStatus.value = btn.dataset.status;
        if (btn.dataset.role === "system") {
          editStatus.disabled = true;
          editRole.disabled = true;
        } else {
          editStatus.disabled = false;
          editRole.disabled = false;
        }
      };
    });
  }

  /* =====================================================
  DELETE
  ===================================================== */

  initDeleteButtons() {
    document.querySelectorAll(".deleteBtn").forEach((btn) => {
      btn.onclick = () => {
        deleteUserId.value = btn.dataset.id;

        deleteUserText.innerText = `Delete user "${btn.dataset.username}"?`;
      };
    });
  }

  /* =====================================================
  FORMS
  ===================================================== */

  bindForms() {
    this.submit("createUserForm", "/api/users/create");
    this.submit("editUserForm", "/api/users/update");
    this.submit("deleteUserForm", "/api/users/delete");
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

        await this.fetchUsers();

        this.applyFilters();

        form.reset();

        $(`#${formId.replace("Form", "Modal")}`).modal("hide");
      } catch (err) {
        console.error("Submit error", err);
      }
    });
  }

  /* =====================================================
  HELPERS
  ===================================================== */

  username(value) {
    return (value || "")
      .trim()
      .replace(/[._-]/g, " ")
      .replace(/\s+/g, " ")
      .toUpperCase();
  }
}

/* ===================================================== */

document.addEventListener("DOMContentLoaded", () => {
  new UsersManager();
});
