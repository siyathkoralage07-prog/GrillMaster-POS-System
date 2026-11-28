let users = [];
let products = [];
let customers = [];
let orders = [];
let cart = [];
let currentUser = null;
let selectedCategory = "All";

const loginView = document.getElementById("loginView");
const posApp = document.getElementById("posApp");
const loginForm = document.getElementById("loginForm");
const loginError = document.getElementById("loginError");
const quickLoginBtns = document.querySelectorAll(".quick-login-btn");
const btnLogout = document.getElementById("btnLogout");

const activeUserName = document.getElementById("activeUserName");
const activeUserRole = document.getElementById("activeUserRole");
const notchTabs = document.querySelectorAll(".notch-tab");
const viewSections = document.querySelectorAll(".view-section");

const menuGrid = document.getElementById("menuGrid");
const railTabs = document.querySelectorAll(".rail-tab");
const activeCategoryHeading = document.getElementById("activeCategoryHeading");
const menuSearchInput = document.getElementById("menuSearchInput");

const cartCustomerSelect = document.getElementById("cartCustomerSelect");
const cartItemsList = document.getElementById("cartItemsList");
const cartSubtotal = document.getElementById("cartSubtotal");
const cartDiscountInput = document.getElementById("cartDiscountInput");
const cartTotal = document.getElementById("cartTotal");
const btnClearCart = document.getElementById("btnClearCart");
const btnCheckout = document.getElementById("btnCheckout");

const productForm = document.getElementById("productForm");
const productsTableBody = document.getElementById("productsTableBody");
const btnSaveProduct = document.getElementById("btnSaveProduct");
const btnCancelProductEdit = document.getElementById("btnCancelProductEdit");

const customerForm = document.getElementById("customerForm");
const customersTableBody = document.getElementById("customersTableBody");
const btnSaveCustomer = document.getElementById("btnSaveCustomer");
const btnCancelCustomerEdit = document.getElementById("btnCancelCustomerEdit");

const ordersTableBody = document.getElementById("ordersTableBody");
const totalSalesAmount = document.getElementById("totalSalesAmount");
const adminStaffPanel = document.getElementById("adminStaffPanel");
const staffTableBody = document.getElementById("staffTableBody");

function loadInitialData() {
    fetch("data/pos-data.json")
        .then(function (response) {
            if (!response.ok) {
                throw new Error("Could not load pos-data.json");
            }
            return response.json();
        })
        .then(function (data) {
            users = data.users;
            products = data.products;
            customers = data.customers;
            orders = data.orders;
        })
        .catch(function (error) {
            loginError.textContent = "Failed to load data/pos-data.json. Run with Live Server or GitHub Pages.";
            console.error(error);
        });
}

function loginUser(usernameInput, passwordInput) {
    let matchedUser = null;

    for (let i = 0; i < users.length; i++) {
        if (users[i].username.toLowerCase() === usernameInput.toLowerCase() && users[i].password === passwordInput) {
            matchedUser = users[i];
            break;
        }
    }

    if (!matchedUser) {
        loginError.textContent = "Invalid username or password. Try admin, manager, or cashier with 123.";
        return;
    }

    currentUser = matchedUser;
    loginError.textContent = "";
    loginForm.reset();

    activeUserName.textContent = currentUser.name;
    activeUserRole.textContent = currentUser.role;

    loginView.classList.add("d-none");
    posApp.classList.remove("d-none");

    applyRolePermissions();
    switchView("posView");
    renderAll();
}

function logoutUser() {
    currentUser = null;
    cart = [];
    posApp.classList.add("d-none");
    loginView.classList.remove("d-none");
}

function applyRolePermissions() {
    if (!currentUser) return;

    const role = currentUser.role;
    const navProducts = document.getElementById("navProducts");

    if (role === "Cashier") {
        navProducts.classList.add("d-none");
        cartDiscountInput.value = 0;
        cartDiscountInput.disabled = true;
        adminStaffPanel.classList.add("d-none");
    } else if (role === "Manager") {
        navProducts.classList.remove("d-none");
        cartDiscountInput.disabled = false;
        adminStaffPanel.classList.add("d-none");
    } else {
        navProducts.classList.remove("d-none");
        cartDiscountInput.disabled = false;
        adminStaffPanel.classList.remove("d-none");
    }
}

function switchView(targetId) {
    for (let i = 0; i < viewSections.length; i++) {
        if (viewSections[i].id === targetId) {
            viewSections[i].classList.remove("d-none");
        } else {
            viewSections[i].classList.add("d-none");
        }
    }

    for (let j = 0; j < notchTabs.length; j++) {
        if (notchTabs[j].getAttribute("data-target") === targetId) {
            notchTabs[j].classList.add("active");
        } else {
            notchTabs[j].classList.remove("active");
        }
    }
}

function renderAll() {
    renderMenuGrid();
    renderCustomerDropdown();
    renderCart();
    renderProductsTable();
    renderCustomersTable();
    renderOrdersTable();
    renderStaffTable();
}

function renderMenuGrid() {
    const query = menuSearchInput.value.trim().toLowerCase();
    menuGrid.innerHTML = "";

    const filtered = products.filter(function (item) {
        const matchesCat = selectedCategory === "All" || item.category === selectedCategory;
        const matchesText = item.name.toLowerCase().includes(query) || item.category.toLowerCase().includes(query);
        return matchesCat && matchesText;
    });

    if (filtered.length === 0) {
        menuGrid.innerHTML = '<div class="col-12"><div class="flat-panel p-4 text-center text-muted">No matching menu items found.</div></div>';
        return;
    }

    for (let i = 0; i < filtered.length; i++) {
        const item = filtered[i];
        const col = document.createElement("div");
        col.className = "col-sm-6 col-xl-4";

        col.innerHTML =
            '<article class="food-card h-100 d-flex flex-column">' +
                '<div class="food-img-wrap">' +
                    '<img src="' + item.image + '" alt="' + item.name + '" class="food-img">' +
                    '<span class="rating-pill"><i class="bi bi-star-fill"></i> ' + item.rating + '</span>' +
                '</div>' +
                '<div class="p-3 d-flex flex-column flex-grow-1">' +
                    '<small class="mono-label text-muted-brown">' + item.category + '</small>' +
                    '<h3 class="h6 fw-extrabold mb-1">' + item.name + '</h3>' +
                    '<p class="small text-muted flex-grow-1 mb-3">' + item.description + '</p>' +
                    '<div class="d-flex justify-content-between align-items-center">' +
                        '<span class="fw-extrabold text-brown-accent mono-label">Rs. ' + item.price + '</span>' +
                        '<button type="button" class="btn btn-sm btn-add-item" data-id="' + item.id + '"><i class="bi bi-plus-lg"></i> Add</button>' +
                    '</div>' +
                '</div>' +
            '</article>';

        menuGrid.appendChild(col);
    }

    const addButtons = menuGrid.querySelectorAll(".btn-add-item");
    for (let j = 0; j < addButtons.length; j++) {
        addButtons[j].addEventListener("click", function () {
            addToCart(this.getAttribute("data-id"));
        });
    }
}

function addToCart(productId) {
    let product = null;
    for (let i = 0; i < products.length; i++) {
        if (products[i].id === productId) {
            product = products[i];
            break;
        }
    }
    if (!product) return;

    let existing = null;
    for (let j = 0; j < cart.length; j++) {
        if (cart[j].id === productId) {
            existing = cart[j];
            break;
        }
    }

    if (existing) {
        existing.qty += 1;
    } else {
        cart.push({
            id: product.id,
            name: product.name,
            price: product.price,
            qty: 1
        });
    }

    renderCart();
}

function updateCartQty(productId, delta) {
    for (let i = 0; i < cart.length; i++) {
        if (cart[i].id === productId) {
            cart[i].qty += delta;
            if (cart[i].qty <= 0) {
                cart.splice(i, 1);
            }
            break;
        }
    }
    renderCart();
}

function renderCart() {
    if (cart.length === 0) {
        cartItemsList.innerHTML = '<p class="small text-muted text-center py-4 mb-0">No items added yet. Tap + on any menu card.</p>';
        cartSubtotal.textContent = "Rs. 0";
        cartTotal.textContent = "Rs. 0";
        return;
    }

    cartItemsList.innerHTML = "";
    let subtotal = 0;

    for (let i = 0; i < cart.length; i++) {
        const item = cart[i];
        const lineTotal = item.price * item.qty;
        subtotal += lineTotal;

        const row = document.createElement("div");
        row.className = "cart-row d-flex justify-content-between align-items-center py-2 border-bottom";
        row.innerHTML =
            '<div class="pe-2">' +
                '<div class="fw-bold small">' + item.name + '</div>' +
                '<small class="text-muted mono-label">Rs. ' + item.price + ' x ' + item.qty + '</small>' +
            '</div>' +
            '<div class="d-flex align-items-center gap-1">' +
                '<button type="button" class="btn btn-xs qty-btn" data-id="' + item.id + '" data-delta="-1">-</button>' +
                '<span class="fw-bold small px-1">' + item.qty + '</span>' +
                '<button type="button" class="btn btn-xs qty-btn" data-id="' + item.id + '" data-delta="1">+</button>' +
            '</div>';

        cartItemsList.appendChild(row);
    }

    const qtyBtns = cartItemsList.querySelectorAll(".qty-btn");
    for (let j = 0; j < qtyBtns.length; j++) {
        qtyBtns[j].addEventListener("click", function () {
            const id = this.getAttribute("data-id");
            const delta = parseInt(this.getAttribute("data-delta"), 10);
            updateCartQty(id, delta);
        });
    }

    let discount = parseInt(cartDiscountInput.value, 10) || 0;
    if (discount < 0) discount = 0;
    if (discount > subtotal) discount = subtotal;

    const finalTotal = subtotal - discount;
    cartSubtotal.textContent = "Rs. " + subtotal;
    cartTotal.textContent = "Rs. " + finalTotal;
}

function checkoutOrder() {
    if (cart.length === 0) {
        alert("Please add at least one burger, fries, or drink to the order first.");
        return;
    }

    let subtotal = 0;
    const orderItems = [];

    for (let i = 0; i < cart.length; i++) {
        subtotal += cart[i].price * cart[i].qty;
        orderItems.push({
            name: cart[i].name,
            qty: cart[i].qty,
            price: cart[i].price
        });
    }

    let discount = parseInt(cartDiscountInput.value, 10) || 0;
    if (discount < 0) discount = 0;
    if (discount > subtotal) discount = subtotal;

    const total = subtotal - discount;
    const customerName = cartCustomerSelect.value || "Walk-in Customer";

    const now = new Date();
    const dateStr = now.getFullYear() + "-" +
        String(now.getMonth() + 1).padStart(2, "0") + "-" +
        String(now.getDate()).padStart(2, "0") + " " +
        String(now.getHours()).padStart(2, "0") + ":" +
        String(now.getMinutes()).padStart(2, "0");

    const newOrder = {
        id: "ORD-" + (1001 + orders.length),
        date: dateStr,
        customer: customerName,
        cashier: currentUser.name,
        items: orderItems,
        discount: discount,
        total: total
    };

    orders.unshift(newOrder);

    for (let k = 0; k < customers.length; k++) {
        if (customers[k].name === customerName && customers[k].id !== "C001") {
            customers[k].points += Math.floor(total / 100);
            break;
        }
    }

    cart = [];
    cartDiscountInput.value = 0;
    renderAll();
    showReceipt(newOrder);
}

function showReceipt(order) {
    let itemsHtml = "";
    for (let i = 0; i < order.items.length; i++) {
        const it = order.items[i];
        itemsHtml += '<div class="d-flex justify-content-between mb-1">' +
            '<span>' + it.qty + 'x ' + it.name + '</span>' +
            '<span>Rs. ' + (it.qty * it.price) + '</span>' +
        '</div>';
    }

    document.getElementById("receiptBody").innerHTML =
        '<div class="text-center border-bottom pb-2 mb-2">' +
            '<strong>GRILLMASTER BURGER SHOP</strong><br>' +
            '<span>Order: ' + order.id + '</span><br>' +
            '<span>' + order.date + '</span>' +
        '</div>' +
        '<div class="mb-2">' +
            '<div>Customer: ' + order.customer + '</div>' +
            '<div>Cashier: ' + order.cashier + '</div>' +
        '</div>' +
        '<div class="border-top border-bottom py-2 mb-2">' + itemsHtml + '</div>' +
        '<div class="d-flex justify-content-between"><span>Discount:</span><span>- Rs. ' + order.discount + '</span></div>' +
        '<div class="d-flex justify-content-between fw-bold fs-6 mt-1"><span>TOTAL PAID:</span><span>Rs. ' + order.total + '</span></div>';

    const modal = new bootstrap.Modal(document.getElementById("receiptModal"));
    modal.show();
}

function renderProductsTable() {
    productsTableBody.innerHTML = "";

    for (let i = 0; i < products.length; i++) {
        const p = products[i];
        const tr = document.createElement("tr");
        tr.innerHTML =
            '<td><div class="d-flex align-items-center gap-2">' +
                '<img src="' + p.image + '" alt="' + p.name + '" class="table-thumb">' +
                '<strong>' + p.name + '</strong>' +
            '</div></td>' +
            '<td><span class="badge flat-badge">' + p.category + '</span></td>' +
            '<td class="mono-label fw-bold">Rs. ' + p.price + '</td>' +
            '<td class="text-end">' +
                '<button type="button" class="btn btn-sm btn-flat-outline me-1 edit-prod-btn" data-id="' + p.id + '"><i class="bi bi-pencil"></i></button>' +
                '<button type="button" class="btn btn-sm btn-danger del-prod-btn" data-id="' + p.id + '"><i class="bi bi-trash"></i></button>' +
            '</td>';
        productsTableBody.appendChild(tr);
    }

    const editBtns = productsTableBody.querySelectorAll(".edit-prod-btn");
    for (let j = 0; j < editBtns.length; j++) {
        editBtns[j].addEventListener("click", function () {
            startEditProduct(this.getAttribute("data-id"));
        });
    }

    const delBtns = productsTableBody.querySelectorAll(".del-prod-btn");
    for (let k = 0; k < delBtns.length; k++) {
        delBtns[k].addEventListener("click", function () {
            deleteProduct(this.getAttribute("data-id"));
        });
    }
}

function saveProduct(event) {
    event.preventDefault();
    const editId = document.getElementById("editProductId").value;
    const name = document.getElementById("prodName").value.trim();
    const category = document.getElementById("prodCategory").value;
    const price = parseInt(document.getElementById("prodPrice").value, 10);
    const imageInput = document.getElementById("prodImage").value.trim();
    const defaultImg = "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=500&q=80";

    if (editId) {
        for (let i = 0; i < products.length; i++) {
            if (products[i].id === editId) {
                products[i].name = name;
                products[i].category = category;
                products[i].price = price;
                if (imageInput) products[i].image = imageInput;
                break;
            }
        }
    } else {
        products.push({
            id: "P" + String(Date.now()).slice(-4),
            name: name,
            category: category,
            price: price,
            rating: "4.8",
            image: imageInput || defaultImg,
            description: "Freshly prepared " + category.toLowerCase() + " item at GrillMaster."
        });
    }

    resetProductForm();
    renderAll();
}

function startEditProduct(id) {
    for (let i = 0; i < products.length; i++) {
        if (products[i].id === id) {
            document.getElementById("editProductId").value = products[i].id;
            document.getElementById("prodName").value = products[i].name;
            document.getElementById("prodCategory").value = products[i].category;
            document.getElementById("prodPrice").value = products[i].price;
            document.getElementById("prodImage").value = products[i].image;
            btnSaveProduct.textContent = "Update";
            btnCancelProductEdit.classList.remove("d-none");
            break;
        }
    }
}

function deleteProduct(id) {
    products = products.filter(function (p) {
        return p.id !== id;
    });
    renderAll();
}

function resetProductForm() {
    productForm.reset();
    document.getElementById("editProductId").value = "";
    btnSaveProduct.textContent = "Add";
    btnCancelProductEdit.classList.add("d-none");
}

function renderCustomerDropdown() {
    cartCustomerSelect.innerHTML = "";
    for (let i = 0; i < customers.length; i++) {
        const opt = document.createElement("option");
        opt.value = customers[i].name;
        opt.textContent = customers[i].name + " (" + customers[i].points + " pts)";
        cartCustomerSelect.appendChild(opt);
    }
}

function renderCustomersTable() {
    customersTableBody.innerHTML = "";
    const canManage = currentUser && (currentUser.role === "Admin" || currentUser.role === "Manager");

    for (let i = 0; i < customers.length; i++) {
        const c = customers[i];
        const tr = document.createElement("tr");

        let actionsHtml = '<span class="small text-muted">View only</span>';
        if (canManage && c.id !== "C001") {
            actionsHtml =
                '<button type="button" class="btn btn-sm btn-flat-outline me-1 edit-cust-btn" data-id="' + c.id + '"><i class="bi bi-pencil"></i></button>' +
                '<button type="button" class="btn btn-sm btn-danger del-cust-btn" data-id="' + c.id + '"><i class="bi bi-trash"></i></button>';
        }

        tr.innerHTML =
            '<td class="mono-label">' + c.id + '</td>' +
            '<td><strong>' + c.name + '</strong></td>' +
            '<td class="mono-label">' + c.phone + '</td>' +
            '<td class="mono-label">' + c.points + ' pts</td>' +
            '<td class="text-end">' + actionsHtml + '</td>';

        customersTableBody.appendChild(tr);
    }

    const editBtns = customersTableBody.querySelectorAll(".edit-cust-btn");
    for (let j = 0; j < editBtns.length; j++) {
        editBtns[j].addEventListener("click", function () {
            startEditCustomer(this.getAttribute("data-id"));
        });
    }

    const delBtns = customersTableBody.querySelectorAll(".del-cust-btn");
    for (let k = 0; k < delBtns.length; k++) {
        delBtns[k].addEventListener("click", function () {
            deleteCustomer(this.getAttribute("data-id"));
        });
    }
}

function saveCustomer(event) {
    event.preventDefault();
    const editId = document.getElementById("editCustomerId").value;
    const name = document.getElementById("custName").value.trim();
    const phone = document.getElementById("custPhone").value.trim();
    const points = parseInt(document.getElementById("custPoints").value, 10) || 0;

    if (editId) {
        for (let i = 0; i < customers.length; i++) {
            if (customers[i].id === editId) {
                customers[i].name = name;
                customers[i].phone = phone;
                customers[i].points = points;
                break;
            }
        }
    } else {
        customers.push({
            id: "C" + String(customers.length + 1).padStart(3, "0"),
            name: name,
            phone: phone,
            points: points
        });
    }

    resetCustomerForm();
    renderAll();
}

function startEditCustomer(id) {
    for (let i = 0; i < customers.length; i++) {
        if (customers[i].id === id) {
            document.getElementById("editCustomerId").value = customers[i].id;
            document.getElementById("custName").value = customers[i].name;
            document.getElementById("custPhone").value = customers[i].phone;
            document.getElementById("custPoints").value = customers[i].points;
            btnSaveCustomer.textContent = "Update";
            btnCancelCustomerEdit.classList.remove("d-none");
            break;
        }
    }
}

function deleteCustomer(id) {
    customers = customers.filter(function (c) {
        return c.id !== id;
    });
    renderAll();
}

function resetCustomerForm() {
    customerForm.reset();
    document.getElementById("editCustomerId").value = "";
    btnSaveCustomer.textContent = "Save";
    btnCancelCustomerEdit.classList.add("d-none");
}

function renderOrdersTable() {
    ordersTableBody.innerHTML = "";
    let totalRevenue = 0;
    const isAdmin = currentUser && currentUser.role === "Admin";

    for (let i = 0; i < orders.length; i++) {
        const o = orders[i];
        totalRevenue += o.total;

        let deleteBtn = "";
        if (isAdmin) {
            deleteBtn = ' <button type="button" class="btn btn-sm btn-danger del-order-btn" data-id="' + o.id + '"><i class="bi bi-trash"></i></button>';
        }

        const tr = document.createElement("tr");
        tr.innerHTML =
            '<td class="mono-label fw-bold">' + o.id + '</td>' +
            '<td class="small">' + o.date + '</td>' +
            '<td>' + o.customer + '</td>' +
            '<td class="small">' + o.cashier + '</td>' +
            '<td class="mono-label fw-bold">Rs. ' + o.total + '</td>' +
            '<td class="text-end">' +
                '<button type="button" class="btn btn-sm btn-flat-outline view-receipt-btn" data-id="' + o.id + '"><i class="bi bi-receipt"></i></button>' +
                deleteBtn +
            '</td>';

        ordersTableBody.appendChild(tr);
    }

    totalSalesAmount.textContent = "Rs. " + totalRevenue;

    const receiptBtns = ordersTableBody.querySelectorAll(".view-receipt-btn");
    for (let j = 0; j < receiptBtns.length; j++) {
        receiptBtns[j].addEventListener("click", function () {
            const id = this.getAttribute("data-id");
            for (let m = 0; m < orders.length; m++) {
                if (orders[m].id === id) {
                    showReceipt(orders[m]);
                    break;
                }
            }
        });
    }

    const delOrderBtns = ordersTableBody.querySelectorAll(".del-order-btn");
    for (let k = 0; k < delOrderBtns.length; k++) {
        delOrderBtns[k].addEventListener("click", function () {
            const id = this.getAttribute("data-id");
            orders = orders.filter(function (ord) {
                return ord.id !== id;
            });
            renderAll();
        });
    }
}

function renderStaffTable() {
    staffTableBody.innerHTML = "";
    const scopes = {
        Admin: "Full POS, Menu CRUD, Customer CRUD, Order Voiding & Staff Overview",
        Manager: "POS with Discounts, Menu CRUD, Customer CRUD & Order Receipts",
        Cashier: "POS Checkout, Add Customers & View Order Receipts"
    };

    for (let i = 0; i < users.length; i++) {
        const u = users[i];
        const tr = document.createElement("tr");
        tr.innerHTML =
            '<td><strong>' + u.name + '</strong></td>' +
            '<td class="mono-label">' + u.username + '</td>' +
            '<td><span class="badge flat-badge">' + u.role + '</span></td>' +
            '<td class="small">' + scopes[u.role] + '</td>';
        staffTableBody.appendChild(tr);
    }
}

loginForm.addEventListener("submit", function (event) {
    event.preventDefault();
    const u = document.getElementById("loginUsername").value.trim();
    const p = document.getElementById("loginPassword").value.trim();
    loginUser(u, p);
});

for (let i = 0; i < quickLoginBtns.length; i++) {
    quickLoginBtns[i].addEventListener("click", function () {
        const demoUser = this.getAttribute("data-user");
        loginUser(demoUser, "123");
    });
}

btnLogout.addEventListener("click", logoutUser);

for (let j = 0; j < notchTabs.length; j++) {
    notchTabs[j].addEventListener("click", function () {
        switchView(this.getAttribute("data-target"));
    });
}

for (let k = 0; k < railTabs.length; k++) {
    railTabs[k].addEventListener("click", function () {
        for (let m = 0; m < railTabs.length; m++) {
            railTabs[m].classList.remove("active");
        }
        this.classList.add("active");
        selectedCategory = this.getAttribute("data-category");
        activeCategoryHeading.textContent = selectedCategory === "All" ? "All Menu Items" : selectedCategory;
        renderMenuGrid();
    });
}

menuSearchInput.addEventListener("input", renderMenuGrid);
cartDiscountInput.addEventListener("input", renderCart);
btnClearCart.addEventListener("click", function () {
    cart = [];
    cartDiscountInput.value = 0;
    renderCart();
});
btnCheckout.addEventListener("click", checkoutOrder);

productForm.addEventListener("submit", saveProduct);
btnCancelProductEdit.addEventListener("click", resetProductForm);

customerForm.addEventListener("submit", saveCustomer);
btnCancelCustomerEdit.addEventListener("click", resetCustomerForm);

loadInitialData();