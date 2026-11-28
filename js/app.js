/* app state and loyalty constants */
const STORAGE_KEY = "grillmaster_pos_v3";
const POINT_EARN_RATE = 100;
const POINT_REDEEM_VALUE = 5;

let users = [];
let products = [];
let customers = [];
let orders = [];
let cart = [];

let currentUser = null;
let selectedCategory = "All";
let customerMode = "walkin";
let discountType = "percent";

/* dom element references */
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

const btnModeWalkin = document.getElementById("btnModeWalkin");
const btnModeLoyalty = document.getElementById("btnModeLoyalty");
const walkinBox = document.getElementById("walkinBox");
const loyaltyBox = document.getElementById("loyaltyBox");
const walkinGuestLabel = document.getElementById("walkinGuestLabel");
const cartCustomerSelect = document.getElementById("cartCustomerSelect");
const selectedMemberPts = document.getElementById("selectedMemberPts");
const chkRedeemPoints = document.getElementById("chkRedeemPoints");

const cartItemsList = document.getElementById("cartItemsList");
const cartSubtotal = document.getElementById("cartSubtotal");
const btnDiscPercent = document.getElementById("btnDiscPercent");
const btnDiscFixed = document.getElementById("btnDiscFixed");
const cartDiscountInput = document.getElementById("cartDiscountInput");
const redeemRow = document.getElementById("redeemRow");
const redeemPtsUsed = document.getElementById("redeemPtsUsed");
const redeemRsOff = document.getElementById("redeemRsOff");
const cartTotal = document.getElementById("cartTotal");
const btnClearCart = document.getElementById("btnClearCart");
const btnCheckout = document.getElementById("btnCheckout");

const productForm = document.getElementById("productForm");
const productsTableBody = document.getElementById("productsTableBody");
const btnSaveProduct = document.getElementById("btnSaveProduct");
const btnCancelProductEdit = document.getElementById("btnCancelProductEdit");
const lowStockBadge = document.getElementById("lowStockBadge");

const customerForm = document.getElementById("customerForm");
const customersTableBody = document.getElementById("customersTableBody");
const btnSaveCustomer = document.getElementById("btnSaveCustomer");
const btnCancelCustomerEdit = document.getElementById("btnCancelCustomerEdit");
const customerCountBadge = document.getElementById("customerCountBadge");

const ordersTableBody = document.getElementById("ordersTableBody");
const totalSalesAmount = document.getElementById("totalSalesAmount");

const employeeForm = document.getElementById("employeeForm");
const staffTableBody = document.getElementById("staffTableBody");
const btnSaveEmp = document.getElementById("btnSaveEmp");
const btnCancelEmpEdit = document.getElementById("btnCancelEmpEdit");

/* save and load local data */
function saveState() {
    const dataToSave = {
        users: users,
        products: products,
        customers: customers,
        orders: orders
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(dataToSave));
}

function loadInitialData() {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
        try {
            const parsed = JSON.parse(saved);
            users = parsed.users || [];
            products = parsed.products || [];
            customers = parsed.customers || [];
            orders = parsed.orders || [];
            return;
        } catch (e) {
            console.warn("Could not read saved data");
        }
    }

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
            saveState();
        })
        .catch(function (error) {
            loginError.textContent = "Failed to load data/pos-data.json. Run with Live Server or GitHub Pages.";
            console.error(error);
        });
}

/* login and role access */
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
    const navEmployees = document.getElementById("navEmployees");

    if (role === "Cashier") {
        navProducts.classList.add("d-none");
        navEmployees.classList.add("d-none");
        cartDiscountInput.value = 0;
        cartDiscountInput.disabled = true;
    } else if (role === "Manager") {
        navProducts.classList.remove("d-none");
        navEmployees.classList.add("d-none");
        cartDiscountInput.disabled = false;
    } else {
        navProducts.classList.remove("d-none");
        navEmployees.classList.remove("d-none");
        cartDiscountInput.disabled = false;
    }
}

function switchView(targetId) {
    if (targetId === "employeesView" && (!currentUser || currentUser.role !== "Admin")) {
        return;
    }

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

/* menu grid and live stock */
function renderMenuGrid() {
    const query = menuSearchInput.value.trim().toLowerCase();
    menuGrid.innerHTML = "";

    const filtered = [];
    for (let i = 0; i < products.length; i++) {
        const item = products[i];
        const matchesCat = selectedCategory === "All" || item.category === selectedCategory;
        const matchesText = item.name.toLowerCase().includes(query) || item.category.toLowerCase().includes(query);
        if (matchesCat && matchesText) {
            filtered.push(item);
        }
    }

    if (filtered.length === 0) {
        menuGrid.innerHTML = '<div class="col-12"><div class="flat-panel p-4 text-center text-muted">No matching menu items found.</div></div>';
        return;
    }

    for (let j = 0; j < filtered.length; j++) {
        const item = filtered[j];
        let inCartQty = 0;
        for (let k = 0; k < cart.length; k++) {
            if (cart[k].id === item.id) {
                inCartQty = cart[k].qty;
                break;
            }
        }

        const stockCount = typeof item.stock === "number" ? item.stock : 20;
        const remainingStock = stockCount - inCartQty;
        const isOut = remainingStock <= 0;
        const isLow = remainingStock > 0 && remainingStock <= 8;

        let stockClass = "stock-pill";
        let stockText = remainingStock + " left";
        if (isOut) {
            stockClass = "stock-pill empty";
            stockText = "Out";
        } else if (isLow) {
            stockClass = "stock-pill low";
            stockText = "Low: " + remainingStock;
        }

        const col = document.createElement("div");
        col.className = "col-sm-6 col-xl-4";

        col.innerHTML =
            '<article class="food-card h-100 d-flex flex-column ' + (isOut ? "out-of-stock" : "") + '">' +
                '<div class="food-img-wrap">' +
                    '<span class="' + stockClass + '">' + stockText + '</span>' +
                    '<img src="' + item.image + '" alt="' + item.name + '" class="food-img">' +
                    '<span class="rating-pill"><i class="bi bi-star-fill"></i> ' + item.rating + '</span>' +
                '</div>' +
                '<div class="p-3 d-flex flex-column flex-grow-1">' +
                    '<small class="text-muted-brown fw-bold">' + item.category + '</small>' +
                    '<h3 class="fun-heading h6 mb-1">' + item.name + '</h3>' +
                    '<p class="small text-muted flex-grow-1 mb-3">' + item.description + '</p>' +
                    '<div class="d-flex justify-content-between align-items-center">' +
                        '<span class="fun-heading text-brown-accent">Rs. ' + item.price + '</span>' +
                        '<button type="button" class="btn btn-sm btn-add-item" data-id="' + item.id + '" ' + (isOut ? "disabled" : "") + '>' +
                            (isOut ? "Sold Out" : '<i class="bi bi-plus-lg"></i> Add') +
                        '</button>' +
                    '</div>' +
                '</div>' +
            '</article>';

        menuGrid.appendChild(col);
    }

    const addButtons = menuGrid.querySelectorAll(".btn-add-item");
    for (let m = 0; m < addButtons.length; m++) {
        addButtons[m].addEventListener("click", function () {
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

    const available = typeof product.stock === "number" ? product.stock : 20;
    if (available <= 0) return;

    let existing = null;
    for (let j = 0; j < cart.length; j++) {
        if (cart[j].id === productId) {
            existing = cart[j];
            break;
        }
    }

    if (existing) {
        if (existing.qty >= available) {
            alert("Only " + available + " units available in stock.");
            return;
        }
        existing.qty += 1;
    } else {
        cart.push({
            id: product.id,
            name: product.name,
            price: product.price,
            qty: 1
        });
    }

    renderMenuGrid();
    renderCart();
}

function updateCartQty(productId, delta) {
    let product = null;
    for (let i = 0; i < products.length; i++) {
        if (products[i].id === productId) {
            product = products[i];
            break;
        }
    }

    for (let j = 0; j < cart.length; j++) {
        if (cart[j].id === productId) {
            const nextQty = cart[j].qty + delta;
            const available = product && typeof product.stock === "number" ? product.stock : 20;
            if (nextQty > available) {
                alert("Cannot exceed available stock (" + available + ").");
                return;
            }
            if (nextQty <= 0) {
                cart.splice(j, 1);
            } else {
                cart[j].qty = nextQty;
            }
            break;
        }
    }
    renderMenuGrid();
    renderCart();
}

/* walk-in vs loyalty mode and totals */
function setCustomerMode(mode) {
    customerMode = mode;
    btnModeWalkin.classList.toggle("active", mode === "walkin");
    btnModeLoyalty.classList.toggle("active", mode === "loyalty");
    walkinBox.classList.toggle("d-none", mode !== "walkin");
    loyaltyBox.classList.toggle("d-none", mode !== "loyalty");

    if (mode === "walkin") {
        chkRedeemPoints.checked = false;
    }
    updateSelectedLoyaltyInfo();
    renderCart();
}

function updateSelectedLoyaltyInfo() {
    const memberId = cartCustomerSelect.value;
    let member = null;
    for (let i = 0; i < customers.length; i++) {
        if (customers[i].id === memberId) {
            member = customers[i];
            break;
        }
    }

    if (!member) {
        selectedMemberPts.textContent = "0 pts available";
        chkRedeemPoints.disabled = true;
        return;
    }

    const rsWorth = member.points * POINT_REDEEM_VALUE;
    selectedMemberPts.textContent = member.points + " pts (Rs. " + rsWorth + " off)";
    chkRedeemPoints.disabled = member.points <= 0;
    if (member.points <= 0) {
        chkRedeemPoints.checked = false;
    }
}

function computeTotals() {
    let subtotal = 0;
    for (let i = 0; i < cart.length; i++) {
        subtotal += cart[i].price * cart[i].qty;
    }

    let rawDisc = parseFloat(cartDiscountInput.value) || 0;
    if (rawDisc < 0) rawDisc = 0;

    let discountRs = 0;
    if (discountType === "percent") {
        if (rawDisc > 100) rawDisc = 100;
        discountRs = Math.round((subtotal * rawDisc) / 100);
    } else {
        discountRs = Math.min(rawDisc, subtotal);
    }

    const afterDiscount = Math.max(0, subtotal - discountRs);

    let pointsRedeemed = 0;
    let redeemDiscountRs = 0;
    if (customerMode === "loyalty" && chkRedeemPoints.checked && afterDiscount > 0) {
        const memberId = cartCustomerSelect.value;
        for (let j = 0; j < customers.length; j++) {
            if (customers[j].id === memberId && customers[j].points > 0) {
                const maxPtsNeeded = Math.floor(afterDiscount / POINT_REDEEM_VALUE);
                pointsRedeemed = Math.min(customers[j].points, maxPtsNeeded);
                redeemDiscountRs = pointsRedeemed * POINT_REDEEM_VALUE;
                break;
            }
        }
    }

    const finalTotal = Math.max(0, afterDiscount - redeemDiscountRs);
    return {
        subtotal: subtotal,
        discountRs: discountRs,
        pointsRedeemed: pointsRedeemed,
        redeemDiscountRs: redeemDiscountRs,
        finalTotal: finalTotal
    };
}

function renderCart() {
    if (cart.length === 0) {
        cartItemsList.innerHTML = '<p class="small text-muted text-center py-4 mb-0">No items added yet. Tap + on any menu card.</p>';
        cartSubtotal.textContent = "Rs. 0";
        cartTotal.textContent = "Rs. 0";
        redeemRow.classList.add("d-none");
        return;
    }

    cartItemsList.innerHTML = "";
    for (let i = 0; i < cart.length; i++) {
        const item = cart[i];
        const row = document.createElement("div");
        row.className = "cart-row d-flex justify-content-between align-items-center py-2 border-bottom";
        row.innerHTML =
            '<div class="pe-2">' +
                '<div class="fw-bold small">' + item.name + '</div>' +
                '<small class="text-muted">Rs. ' + item.price + ' x ' + item.qty + '</small>' +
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

    const totals = computeTotals();
    cartSubtotal.textContent = "Rs. " + totals.subtotal;

    if (totals.pointsRedeemed > 0) {
        redeemRow.classList.remove("d-none");
        redeemPtsUsed.textContent = totals.pointsRedeemed;
        redeemRsOff.textContent = "- Rs. " + totals.redeemDiscountRs;
    } else {
        redeemRow.classList.add("d-none");
    }

    cartTotal.textContent = "Rs. " + totals.finalTotal;
}

/* checkout and printable receipt */
function checkoutOrder() {
    if (cart.length === 0) {
        alert("Please add at least one burger, fries, or drink to the order first.");
        return;
    }

    const totals = computeTotals();
    const orderNumber = "ORD-" + (1001 + orders.length);

    let customerLabel = "";
    let pointsEarned = 0;

    if (customerMode === "walkin") {
        const tag = walkinGuestLabel.value.trim();
        customerLabel = tag ? "Walk-in (" + tag + ")" : "Walk-in #" + (1001 + orders.length);
    } else {
        let member = null;
        for (let i = 0; i < customers.length; i++) {
            if (customers[i].id === cartCustomerSelect.value) {
                member = customers[i];
                break;
            }
        }
        if (!member) {
            alert("Please select a Loyalty Club member or switch to Walk-in.");
            return;
        }
        customerLabel = member.name + " (" + member.id + ")";
        member.points = Math.max(0, member.points - totals.pointsRedeemed);
        pointsEarned = Math.floor(totals.finalTotal / POINT_EARN_RATE);
        member.points += pointsEarned;
    }

    const orderItems = [];
    for (let j = 0; j < cart.length; j++) {
        const cItem = cart[j];
        for (let k = 0; k < products.length; k++) {
            if (products[k].id === cItem.id) {
                const currentStock = typeof products[k].stock === "number" ? products[k].stock : 20;
                products[k].stock = Math.max(0, currentStock - cItem.qty);
                break;
            }
        }
        orderItems.push({
            name: cItem.name,
            qty: cItem.qty,
            price: cItem.price
        });
    }

    const now = new Date();
    const dateStr = now.getFullYear() + "-" +
        String(now.getMonth() + 1).padStart(2, "0") + "-" +
        String(now.getDate()).padStart(2, "0") + " " +
        String(now.getHours()).padStart(2, "0") + ":" +
        String(now.getMinutes()).padStart(2, "0");

    const newOrder = {
        id: orderNumber,
        date: dateStr,
        customerType: customerMode,
        customer: customerLabel,
        cashier: currentUser.name,
        items: orderItems,
        subtotal: totals.subtotal,
        discount: totals.discountRs,
        pointsRedeemed: totals.pointsRedeemed,
        redeemDiscountRs: totals.redeemDiscountRs,
        pointsEarned: pointsEarned,
        total: totals.finalTotal
    };

    orders.unshift(newOrder);
    cart = [];
    cartDiscountInput.value = 0;
    walkinGuestLabel.value = "";
    chkRedeemPoints.checked = false;

    saveState();
    renderAll();
    showReceipt(newOrder);
}

function showReceipt(order) {
    let itemsHtml = "";
    for (let i = 0; i < order.items.length; i++) {
        const it = order.items[i];
        itemsHtml +=
            '<div class="d-flex justify-content-between mb-1">' +
                '<span>' + it.qty + 'x ' + it.name + '</span>' +
                '<span>Rs. ' + (it.qty * it.price) + '</span>' +
            '</div>';
    }

    let loyaltyLines = "";
    if (order.customerType === "loyalty") {
        loyaltyLines =
            '<div class="mt-2 pt-2 border-top">' +
                '<div>Points Redeemed: -' + (order.pointsRedeemed || 0) + ' pts (Rs. ' + (order.redeemDiscountRs || 0) + ')</div>' +
                '<div>Points Earned: +' + (order.pointsEarned || 0) + ' pts</div>' +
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
        '<div class="d-flex justify-content-between"><span>Subtotal:</span><span>Rs. ' + (order.subtotal || order.total) + '</span></div>' +
        '<div class="d-flex justify-content-between"><span>Discount:</span><span>- Rs. ' + (order.discount || 0) + '</span></div>' +
        loyaltyLines +
        '<div class="d-flex justify-content-between fw-bold fs-6 border-top pt-2 mt-2"><span>TOTAL PAID:</span><span>Rs. ' + order.total + '</span></div>';

    const modal = new bootstrap.Modal(document.getElementById("receiptModal"));
    modal.show();
}

/* products and inventory crud */
function renderProductsTable() {
    productsTableBody.innerHTML = "";
    let lowCount = 0;

    for (let i = 0; i < products.length; i++) {
        const p = products[i];
        const stockCount = typeof p.stock === "number" ? p.stock : 20;
        if (stockCount <= 8) lowCount++;

        let stockLabel = '<span class="badge bg-success">' + stockCount + ' in stock</span>';
        if (stockCount === 0) {
            stockLabel = '<span class="badge bg-danger">0 (Out)</span>';
        } else if (stockCount <= 8) {
            stockLabel = '<span class="badge bg-warning text-dark">' + stockCount + ' (Low)</span>';
        }

        const tr = document.createElement("tr");
        tr.innerHTML =
            '<td><div class="d-flex align-items-center gap-2">' +
                '<img src="' + p.image + '" alt="' + p.name + '" class="table-thumb">' +
                '<strong>' + p.name + '</strong>' +
            '</div></td>' +
            '<td><span class="badge flat-badge">' + p.category + '</span></td>' +
            '<td class="fw-bold">Rs. ' + p.price + '</td>' +
            '<td>' + stockLabel + '</td>' +
            '<td><button type="button" class="btn btn-sm btn-flat-outline restock-btn" data-id="' + p.id + '">+10 Stock</button></td>' +
            '<td class="text-end">' +
                '<button type="button" class="btn btn-sm btn-flat-outline me-1 edit-prod-btn" data-id="' + p.id + '"><i class="bi bi-pencil"></i></button>' +
                '<button type="button" class="btn btn-sm btn-danger del-prod-btn" data-id="' + p.id + '"><i class="bi bi-trash"></i></button>' +
            '</td>';
        productsTableBody.appendChild(tr);
    }

    lowStockBadge.textContent = lowCount + " Low Stock";

    const restockBtns = productsTableBody.querySelectorAll(".restock-btn");
    for (let j = 0; j < restockBtns.length; j++) {
        restockBtns[j].addEventListener("click", function () {
            const id = this.getAttribute("data-id");
            for (let k = 0; k < products.length; k++) {
                if (products[k].id === id) {
                    const currentStock = typeof products[k].stock === "number" ? products[k].stock : 20;
                    products[k].stock = currentStock + 10;
                    break;
                }
            }
            saveState();
            renderAll();
        });
    }

    const editBtns = productsTableBody.querySelectorAll(".edit-prod-btn");
    for (let m = 0; m < editBtns.length; m++) {
        editBtns[m].addEventListener("click", function () {
            startEditProduct(this.getAttribute("data-id"));
        });
    }

    const delBtns = productsTableBody.querySelectorAll(".del-prod-btn");
    for (let n = 0; n < delBtns.length; n++) {
        delBtns[n].addEventListener("click", function () {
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
    const stock = parseInt(document.getElementById("prodStock").value, 10) || 0;
    const imageInput = document.getElementById("prodImage").value.trim();
    const defaultImg = "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=500&q=80";

    if (editId) {
        for (let i = 0; i < products.length; i++) {
            if (products[i].id === editId) {
                products[i].name = name;
                products[i].category = category;
                products[i].price = price;
                products[i].stock = stock;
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
            stock: stock,
            rating: "4.8",
            image: imageInput || defaultImg,
            description: "Freshly prepared " + category.toLowerCase() + " item at GrillMaster."
        });
    }

    resetProductForm();
    saveState();
    renderAll();
}

function startEditProduct(id) {
    for (let i = 0; i < products.length; i++) {
        if (products[i].id === id) {
            document.getElementById("editProductId").value = products[i].id;
            document.getElementById("prodName").value = products[i].name;
            document.getElementById("prodCategory").value = products[i].category;
            document.getElementById("prodPrice").value = products[i].price;
            document.getElementById("prodStock").value = typeof products[i].stock === "number" ? products[i].stock : 20;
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
    saveState();
    renderAll();
}

function resetProductForm() {
    productForm.reset();
    document.getElementById("editProductId").value = "";
    btnSaveProduct.textContent = "Add";
    btnCancelProductEdit.classList.add("d-none");
}

/* loyalty customers crud */
function renderCustomerDropdown() {
    const prevSelected = cartCustomerSelect.value;
    cartCustomerSelect.innerHTML = "";
    let foundPrev = false;

    for (let i = 0; i < customers.length; i++) {
        if (customers[i].name === "Walk-in Customer") continue;
        const opt = document.createElement("option");
        opt.value = customers[i].id;
        opt.textContent = customers[i].name + " (" + customers[i].points + " pts)";
        cartCustomerSelect.appendChild(opt);
        if (customers[i].id === prevSelected) {
            foundPrev = true;
        }
    }

    if (foundPrev) {
        cartCustomerSelect.value = prevSelected;
    }
    updateSelectedLoyaltyInfo();
}

function renderCustomersTable() {
    customersTableBody.innerHTML = "";
    const canManage = currentUser && (currentUser.role === "Admin" || currentUser.role === "Manager");
    let count = 0;

    for (let i = 0; i < customers.length; i++) {
        const c = customers[i];
        if (c.name === "Walk-in Customer") continue;
        count++;

        const tr = document.createElement("tr");
        let actionsHtml = '<span class="small text-muted">View only</span>';
        if (canManage) {
            actionsHtml =
                '<button type="button" class="btn btn-sm btn-flat-outline me-1 edit-cust-btn" data-id="' + c.id + '"><i class="bi bi-pencil"></i></button>' +
                '<button type="button" class="btn btn-sm btn-danger del-cust-btn" data-id="' + c.id + '"><i class="bi bi-trash"></i></button>';
        }

        tr.innerHTML =
            '<td>' + c.id + '</td>' +
            '<td><strong>' + c.name + '</strong></td>' +
            '<td>' + c.phone + '</td>' +
            '<td><span class="badge flat-badge">' + c.points + ' pts</span></td>' +
            '<td class="fw-bold text-success">Rs. ' + (c.points * POINT_REDEEM_VALUE) + '</td>' +
            '<td class="text-end">' + actionsHtml + '</td>';

        customersTableBody.appendChild(tr);
    }

    customerCountBadge.textContent = count + " Members";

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
            id: "C" + String(Date.now()).slice(-3),
            name: name,
            phone: phone,
            points: points
        });
    }

    resetCustomerForm();
    saveState();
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
    saveState();
    renderAll();
}

function resetCustomerForm() {
    customerForm.reset();
    document.getElementById("editCustomerId").value = "";
    btnSaveCustomer.textContent = "Save";
    btnCancelCustomerEdit.classList.add("d-none");
}

/* orders history */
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
            '<td class="fw-bold">' + o.id + '</td>' +
            '<td class="small">' + o.date + '</td>' +
            '<td>' + o.customer + '</td>' +
            '<td class="small">' + o.cashier + '</td>' +
            '<td class="fw-bold">Rs. ' + o.total + '</td>' +
            '<td class="text-end">' +
                '<button type="button" class="btn btn-sm btn-flat-outline view-receipt-btn" data-id="' + o.id + '"><i class="bi bi-printer"></i></button>' +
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
            saveState();
            renderAll();
        });
    }
}

/* admin only employee crud */
function renderStaffTable() {
    staffTableBody.innerHTML = "";

    for (let i = 0; i < users.length; i++) {
        const u = users[i];
        const empId = u.id || "EMP-0" + (i + 1);
        const canDelete = currentUser && u.username !== currentUser.username;

        let delBtnHtml = "";
        if (canDelete) {
            delBtnHtml = '<button type="button" class="btn btn-sm btn-danger del-emp-btn" data-user="' + u.username + '"><i class="bi bi-trash"></i></button>';
        }

        const tr = document.createElement("tr");
        tr.innerHTML =
            '<td class="fw-bold">' + empId + '</td>' +
            '<td><strong>' + u.name + '</strong></td>' +
            '<td>' + u.username + '</td>' +
            '<td><span class="badge flat-badge">' + u.role + '</span></td>' +
            '<td class="small">' + (u.phone || "077-0000000") + '</td>' +
            '<td class="small">' + (u.shift || "Full Day") + ' • Rs. ' + (u.hourlyRate || 650) + '/hr</td>' +
            '<td class="text-end">' +
                '<button type="button" class="btn btn-sm btn-flat-outline me-1 edit-emp-btn" data-user="' + u.username + '"><i class="bi bi-pencil"></i></button>' +
                delBtnHtml +
            '</td>';
        staffTableBody.appendChild(tr);
    }

    const editBtns = staffTableBody.querySelectorAll(".edit-emp-btn");
    for (let j = 0; j < editBtns.length; j++) {
        editBtns[j].addEventListener("click", function () {
            const uname = this.getAttribute("data-user");
            for (let k = 0; k < users.length; k++) {
                if (users[k].username === uname) {
                    document.getElementById("editEmpId").value = users[k].username;
                    document.getElementById("empName").value = users[k].name;
                    document.getElementById("empUsername").value = users[k].username;
                    document.getElementById("empPassword").value = users[k].password;
                    document.getElementById("empRole").value = users[k].role;
                    document.getElementById("empPhone").value = users[k].phone || "";
                    document.getElementById("empShift").value = users[k].shift || "";
                    document.getElementById("empRate").value = users[k].hourlyRate || 650;
                    btnSaveEmp.textContent = "Update";
                    btnCancelEmpEdit.classList.remove("d-none");
                    break;
                }
            }
        });
    }

    const delBtns = staffTableBody.querySelectorAll(".del-emp-btn");
    for (let m = 0; m < delBtns.length; m++) {
        delBtns[m].addEventListener("click", function () {
            const uname = this.getAttribute("data-user");
            users = users.filter(function (u) {
                return u.username !== uname;
            });
            saveState();
            renderAll();
        });
    }
}

function saveEmployee(event) {
    event.preventDefault();
    const editUsername = document.getElementById("editEmpId").value;
    const name = document.getElementById("empName").value.trim();
    const username = document.getElementById("empUsername").value.trim();
    const password = document.getElementById("empPassword").value.trim();
    const role = document.getElementById("empRole").value;
    const phone = document.getElementById("empPhone").value.trim();
    const shift = document.getElementById("empShift").value.trim();
    const hourlyRate = parseInt(document.getElementById("empRate").value, 10) || 650;

    if (editUsername) {
        for (let i = 0; i < users.length; i++) {
            if (users[i].username === editUsername) {
                users[i].name = name;
                users[i].username = username;
                users[i].password = password;
                users[i].role = role;
                users[i].phone = phone;
                users[i].shift = shift;
                users[i].hourlyRate = hourlyRate;
                break;
            }
        }
    } else {
        users.push({
            id: "EMP-" + String(users.length + 1).padStart(2, "0"),
            name: name,
            username: username,
            password: password,
            role: role,
            phone: phone,
            shift: shift,
            hourlyRate: hourlyRate
        });
    }

    resetEmployeeForm();
    saveState();
    renderAll();
}

function resetEmployeeForm() {
    employeeForm.reset();
    document.getElementById("editEmpId").value = "";
    btnSaveEmp.textContent = "Add Employee";
    btnCancelEmpEdit.classList.add("d-none");
}

/* event listeners */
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

btnModeWalkin.addEventListener("click", function () {
    setCustomerMode("walkin");
});

btnModeLoyalty.addEventListener("click", function () {
    setCustomerMode("loyalty");
});

cartCustomerSelect.addEventListener("change", function () {
    updateSelectedLoyaltyInfo();
    renderCart();
});

chkRedeemPoints.addEventListener("change", renderCart);

btnDiscPercent.addEventListener("click", function () {
    discountType = "percent";
    btnDiscPercent.classList.add("active");
    btnDiscFixed.classList.remove("active");
    renderCart();
});

btnDiscFixed.addEventListener("click", function () {
    discountType = "fixed";
    btnDiscFixed.classList.add("active");
    btnDiscPercent.classList.remove("active");
    renderCart();
});

cartDiscountInput.addEventListener("input", renderCart);

btnClearCart.addEventListener("click", function () {
    cart = [];
    cartDiscountInput.value = 0;
    chkRedeemPoints.checked = false;
    renderMenuGrid();
    renderCart();
});

btnCheckout.addEventListener("click", checkoutOrder);

productForm.addEventListener("submit", saveProduct);
btnCancelProductEdit.addEventListener("click", resetProductForm);

customerForm.addEventListener("submit", saveCustomer);
btnCancelCustomerEdit.addEventListener("click", resetCustomerForm);

employeeForm.addEventListener("submit", saveEmployee);
btnCancelEmpEdit.addEventListener("click", resetEmployeeForm);

document.getElementById("btnPrintReceipt").addEventListener("click", function () {
    window.print();
});

loadInitialData();