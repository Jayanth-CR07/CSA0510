/* =========================================================
   MUNICIPAL PROPERTY TAX MANAGEMENT SYSTEM
   ========================================================= */


/* =========================================================
   LOCAL STORAGE DATABASE & AUTH CONFIG
   ========================================================= */

const DB_KEYS = {
    owners: "municipal_app_owners",
    properties: "municipal_app_properties",
    slabs: "municipal_app_taxslabs",
    assessments: "municipal_app_assessments",
    payments: "municipal_app_payments"
};

const SESSION_KEY = "municipal_app_session";

const ADMIN_CREDENTIALS = {
    username: "admin",
    password: "admin123"
};

const DEFAULT_SLABS = [
    { id: "TS001", type: "Residential", zone: "Zone A", rate: 5, penalty: 2, year: 2026 },
    { id: "TS002", type: "Residential", zone: "Zone B", rate: 4, penalty: 2, year: 2026 },
    { id: "TS003", type: "Residential", zone: "Zone C", rate: 3, penalty: 1.5, year: 2026 },
    { id: "TS004", type: "Commercial", zone: "Zone A", rate: 12, penalty: 3, year: 2026 },
    { id: "TS005", type: "Commercial", zone: "Zone B", rate: 10, penalty: 3, year: 2026 },
    { id: "TS006", type: "Commercial", zone: "Zone C", rate: 8, penalty: 2, year: 2026 },
    { id: "TS007", type: "Industrial", zone: "Zone A", rate: 15, penalty: 4, year: 2026 },
    { id: "TS008", type: "Industrial", zone: "Zone B", rate: 13, penalty: 4, year: 2026 },
    { id: "TS009", type: "Industrial", zone: "Zone C", rate: 10, penalty: 3, year: 2026 }
];


/* =========================================================
   DATABASE FUNCTIONS
   ========================================================= */

function getData(key) {
    try {
        return JSON.parse(localStorage.getItem(key)) || [];
    } catch (error) {
        return [];
    }
}

function saveData(key, data) {
    localStorage.setItem(key, JSON.stringify(data));
}

function initializeDatabase() {
    if (!localStorage.getItem(DB_KEYS.owners)) {
        saveData(DB_KEYS.owners, []);
    }

    if (!localStorage.getItem(DB_KEYS.properties)) {
        saveData(DB_KEYS.properties, []);
    }

    if (!localStorage.getItem(DB_KEYS.slabs)) {
        saveData(DB_KEYS.slabs, DEFAULT_SLABS);
    }

    if (!localStorage.getItem(DB_KEYS.assessments)) {
        saveData(DB_KEYS.assessments, []);
    }

    if (!localStorage.getItem(DB_KEYS.payments)) {
        saveData(DB_KEYS.payments, []);
    }
}


/* =========================================================
   SESSION HELPERS
   ========================================================= */

function getSession() {
    try {
        return JSON.parse(localStorage.getItem(SESSION_KEY)) || null;
    } catch (error) {
        return null;
    }
}

function setSession(session) {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

function getLoggedInOwner() {
    const session = getSession();
    if (!session || session.role !== "user" || !session.ownerId) {
        return null;
    }
    return getData(DB_KEYS.owners).find(o => o.id === session.ownerId) || null;
}


/* =========================================================
   UTILITY FUNCTIONS
   ========================================================= */

function generateId(prefix, data) {
    let max = 0;

    data.forEach(item => {
        const number = parseInt(String(item.id).replace(prefix, ""), 10);
        if (!isNaN(number) && number > max) {
            max = number;
        }
    });

    return prefix + String(max + 1).padStart(4, "0");
}

function formatMoney(value) {
    return "₹" + Number(value || 0).toLocaleString("en-IN", {
        maximumFractionDigits: 2
    });
}

function setText(id, value) {
    const element = document.getElementById(id);
    if (element) {
        element.textContent = value;
    }
}

function escapeHtml(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

function showToast(message) {
    const toast = document.getElementById("toast");
    toast.textContent = message;
    toast.classList.add("show");

    setTimeout(() => {
        toast.classList.remove("show");
    }, 3000);
}


/* =========================================================
   LOGIN & REGISTRATION
   ========================================================= */

function clearAuthMessages() {
    const ids = ["userLoginMessage", "userSignupMessage", "adminLoginMessage"];
    ids.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.innerHTML = "";
    });
}

function switchPortalTab(role) {
    clearAuthMessages();

    const isUser = role === "user";
    document.getElementById("tabUserPortal").classList.toggle("active", isUser);
    document.getElementById("tabAdminPortal").classList.toggle("active", !isUser);
    document.getElementById("userAuthPanel").classList.toggle("active", isUser);
    document.getElementById("adminAuthPanel").classList.toggle("active", !isUser);
}

function switchUserAuthMode(mode) {
    clearAuthMessages();

    const isLogin = mode === "login";
    document.getElementById("subTabUserLogin").classList.toggle("active", isLogin);
    document.getElementById("subTabUserSignup").classList.toggle("active", !isLogin);
    document.getElementById("userLoginForm").classList.toggle("active", isLogin);
    document.getElementById("userSignupForm").classList.toggle("active", !isLogin);
}

function handleUserLogin(event) {
    event.preventDefault();
    clearAuthMessages();

    const key = document.getElementById("userLoginKey").value.trim().toLowerCase();
    const owner = getData(DB_KEYS.owners).find(
        o => o.id.toLowerCase() === key || o.phone.toLowerCase() === key
    );

    if (!owner) {
        document.getElementById("userLoginMessage").innerHTML = `
            <div class="auth-error">
                Account not found. Check your Owner ID / Phone Number or sign up as a New User.
            </div>
        `;
        return;
    }

    setSession({ role: "user", ownerId: owner.id });
    event.target.reset();
    enterUserPortal();
}

function handleUserSignup(event) {
    event.preventDefault();
    clearAuthMessages();

    const owners = getData(DB_KEYS.owners);
    const name = document.getElementById("signupName").value.trim();
    const phone = document.getElementById("signupPhone").value.trim();
    const email = document.getElementById("signupEmail").value.trim();
    const address = document.getElementById("signupAddress").value.trim();

    if (owners.some(o => o.phone === phone)) {
        document.getElementById("userSignupMessage").innerHTML = `
            <div class="auth-error">
                This phone number is already registered. Please use Existing User Login.
            </div>
        `;
        return;
    }

    const newOwner = {
        id: generateId("O", owners),
        name,
        phone,
        email,
        address
    };

    owners.push(newOwner);
    saveData(DB_KEYS.owners, owners);
    event.target.reset();

    document.getElementById("userLoginKey").value = newOwner.id;
    document.getElementById("userSignupMessage").innerHTML = `
        <div class="auth-success">
            Account created successfully! Your Owner ID is <strong>${escapeHtml(newOwner.id)}</strong>.<br>
            <button type="button"
                    class="primary-btn sm-btn"
                    style="margin-top: 8px;"
                    onclick="loginWithOwnerId('${escapeHtml(newOwner.id)}')">
                Continue to User Portal
            </button>
        </div>
    `;
}

function loginWithOwnerId(ownerId) {
    const owner = getData(DB_KEYS.owners).find(o => o.id === ownerId);
    if (!owner) return;

    setSession({ role: "user", ownerId: owner.id });
    enterUserPortal();
}

function handleAdminLogin(event) {
    event.preventDefault();
    clearAuthMessages();

    const username = document.getElementById("adminUsername").value.trim();
    const password = document.getElementById("adminPassword").value;

    if (username !== ADMIN_CREDENTIALS.username || password !== ADMIN_CREDENTIALS.password) {
        document.getElementById("adminLoginMessage").innerHTML = `
            <div class="auth-error">
                Invalid Administrator username or password.
            </div>
        `;
        return;
    }

    setSession({ role: "admin" });
    event.target.reset();
    enterAdminPortal();
}

function enterAdminPortal() {
    document.getElementById("loginScreen").classList.add("hidden");
    document.getElementById("userApp").classList.add("hidden");
    document.getElementById("adminApp").classList.remove("hidden");

    const defaultBtn = document.querySelector("#adminApp .nav-item");
    showAdminPage("dashboard", defaultBtn);
}

function enterUserPortal() {
    const owner = getLoggedInOwner();
    if (!owner) {
        logout();
        return;
    }

    document.getElementById("loginScreen").classList.add("hidden");
    document.getElementById("adminApp").classList.add("hidden");
    document.getElementById("userApp").classList.remove("hidden");

    setText("userDisplayName", owner.name);
    setText("userDisplayId", "ID: " + owner.id);
    setText("userAvatar", owner.name ? owner.name.charAt(0).toUpperCase() : "U");
    setText("userWelcomeHeading", "Welcome, " + owner.name);

    const defaultBtn = document.querySelector("#userApp .nav-item");
    showUserPage("userDashboard", defaultBtn);
}

function logout() {
    localStorage.removeItem(SESSION_KEY);

    document.querySelectorAll(".modal").forEach(modal => {
        modal.classList.remove("show");
    });

    clearAuthMessages();
    document.getElementById("userLoginForm").reset();
    document.getElementById("userSignupForm").reset();
    document.getElementById("adminLoginForm").reset();

    document.getElementById("adminApp").classList.add("hidden");
    document.getElementById("userApp").classList.add("hidden");
    document.getElementById("loginScreen").classList.remove("hidden");

    switchPortalTab("user");
    switchUserAuthMode("login");
}


/* =========================================================
   ADMIN PAGE NAVIGATION
   ========================================================= */

const adminPageNames = {
    dashboard: [
        "Dashboard",
        "Municipal Property Tax Management System"
    ],
    owners: [
        "Property Owners",
        "Manage registered property owners"
    ],
    properties: [
        "Properties",
        "Manage municipal property records"
    ],
    assessments: [
        "Tax Assessments",
        "Annual property tax assessments"
    ],
    taxslabs: [
        "Tax Slabs",
        "Property tax rate master data"
    ],
    payments: [
        "Payments",
        "Property tax payment management"
    ],
    dues: [
        "Pending Dues",
        "Outstanding property tax"
    ],
    reports: [
        "Reports",
        "Municipal tax collection reports"
    ]
};

function showAdminPage(pageId, button = null) {
    document.querySelectorAll("#adminApp .page").forEach(page => {
        page.classList.remove("active-page");
    });

    const selectedPage = document.getElementById(pageId);
    if (selectedPage) {
        selectedPage.classList.add("active-page");
    }

    document.querySelectorAll("#adminApp .nav-item").forEach(item => {
        item.classList.remove("active");
    });

    if (button) {
        button.classList.add("active");
    } else {
        document.querySelectorAll("#adminApp .nav-item").forEach(item => {
            if (item.getAttribute("onclick")?.includes(`'${pageId}'`)) {
                item.classList.add("active");
            }
        });
    }

    if (adminPageNames[pageId]) {
        setText("pageTitle", adminPageNames[pageId][0]);
        setText("pageSubtitle", adminPageNames[pageId][1]);
    }

    renderAdminAll();
}


/* =========================================================
   USER PAGE NAVIGATION
   ========================================================= */

const userPageNames = {
    userDashboard: [
        "Dashboard",
        "View your property records and pay tax dues"
    ],
    userPropertiesPage: [
        "My Properties",
        "Properties registered under your account"
    ],
    userAssessmentsPage: [
        "My Assessments",
        "Annual tax assessments for your properties"
    ],
    userDuesPage: [
        "Pending Dues",
        "Outstanding tax balances and late penalties"
    ],
    userPaymentsPage: [
        "My Payments",
        "History of recorded tax payments"
    ],
    userProfilePage: [
        "My Profile",
        "Registered property owner details"
    ]
};

function showUserPage(pageId, button = null) {
    document.querySelectorAll("#userApp .page").forEach(page => {
        page.classList.remove("active-page");
    });

    const selectedPage = document.getElementById(pageId);
    if (selectedPage) {
        selectedPage.classList.add("active-page");
    }

    document.querySelectorAll("#userApp .nav-item").forEach(item => {
        item.classList.remove("active");
    });

    if (button) {
        button.classList.add("active");
    } else {
        document.querySelectorAll("#userApp .nav-item").forEach(item => {
            if (item.getAttribute("onclick")?.includes(`'${pageId}'`)) {
                item.classList.add("active");
            }
        });
    }

    if (userPageNames[pageId]) {
        setText("userPageTitle", userPageNames[pageId][0]);
        setText("userPageSubtitle", userPageNames[pageId][1]);
    }

    renderUserAll();
}


/* =========================================================
   MODALS
   ========================================================= */

function openModal(id) {
    if (id === "ownerModal") {
        document.getElementById("ownerForm").reset();
        document.getElementById("ownerId").value = "";
        setText("ownerModalTitle", "Add Property Owner");
    }

    if (id === "propertyModal") {
        if (getData(DB_KEYS.owners).length === 0) {
            showToast("Please add a property owner first.");
            return;
        }
        document.getElementById("propertyForm").reset();
        document.getElementById("propertyId").value = "";
        setText("propertyModalTitle", "Register Property");
        setText("propertySubmitBtn", "Register Property");
        populateOwnerSelect();
    }

    if (id === "assessmentModal") {
        if (getData(DB_KEYS.properties).length === 0) {
            showToast("Please register a property first.");
            return;
        }
        document.getElementById("assessmentForm").reset();
        document.getElementById("assessmentId").value = "";
        document.getElementById("assessmentYear").value = 2026;
        setText("assessmentModalTitle", "Create Tax Assessment");
        setText("assessmentSubmitBtn", "Create Assessment");
        populatePropertySelect();
        updateSlabPreview();
    }

    if (id === "slabModal") {
        document.getElementById("slabForm").reset();
        document.getElementById("slabId").value = "";
        document.getElementById("slabYear").value = 2026;
        setText("slabModalTitle", "Add Tax Slab");
    }

    if (id === "paymentModal") {
        const hasPending = getData(DB_KEYS.assessments).some(
            a => Number(a.tax) - getPaidAmount(a.id) > 0
        );
        if (!hasPending) {
            showToast("No pending assessments available for payment.");
            return;
        }
        document.getElementById("paymentForm").reset();
        document.getElementById("paymentBalance").value = "₹0";
        populateAssessmentSelect();
    }

    document.getElementById(id).classList.add("show");
}

function closeModal(id) {
    document.getElementById(id).classList.remove("show");
}

window.addEventListener("click", function(event) {
    if (event.target.classList.contains("modal")) {
        event.target.classList.remove("show");
    }
});


/* =========================================================
   ADMIN: OWNER MANAGEMENT
   ========================================================= */

function editOwner(ownerId) {
    const owner = getData(DB_KEYS.owners).find(o => o.id === ownerId);
    if (!owner) return;

    document.getElementById("ownerId").value = owner.id;
    document.getElementById("ownerName").value = owner.name;
    document.getElementById("ownerPhone").value = owner.phone;
    document.getElementById("ownerEmail").value = owner.email;
    document.getElementById("ownerAddress").value = owner.address;
    setText("ownerModalTitle", "Edit Property Owner");

    document.getElementById("ownerModal").classList.add("show");
}

function saveOwner(event) {
    event.preventDefault();

    const owners = getData(DB_KEYS.owners);
    const id = document.getElementById("ownerId").value.trim();
    const name = document.getElementById("ownerName").value.trim();
    const phone = document.getElementById("ownerPhone").value.trim();
    const email = document.getElementById("ownerEmail").value.trim();
    const address = document.getElementById("ownerAddress").value.trim();

    const duplicatePhone = owners.some(
        o => o.phone === phone && o.id !== id
    );
    if (duplicatePhone) {
        showToast("An owner with this phone number already exists.");
        return;
    }

    if (id) {
        const index = owners.findIndex(o => o.id === id);
        if (index === -1) return;
        owners[index] = { id, name, phone, email, address };
        showToast("Owner updated successfully.");
    } else {
        owners.push({
            id: generateId("O", owners),
            name,
            phone,
            email,
            address
        });
        showToast("Owner registered successfully.");
    }

    saveData(DB_KEYS.owners, owners);
    event.target.reset();
    closeModal("ownerModal");
    renderAdminAll();
}

function deleteOwner(ownerId) {
    const owners = getData(DB_KEYS.owners);
    const owner = owners.find(o => o.id === ownerId);
    if (!owner) return;

    const properties = getData(DB_KEYS.properties);
    const linkedPropertyIds = properties
        .filter(p => p.ownerId === ownerId)
        .map(p => p.id);

    const message = linkedPropertyIds.length > 0
        ? `Delete owner "${owner.name}" and ${linkedPropertyIds.length} linked propert${linkedPropertyIds.length === 1 ? "y" : "ies"} (including assessments and payments)?`
        : `Are you sure you want to delete owner "${owner.name}"?`;

    if (!confirm(message)) return;

    const assessments = getData(DB_KEYS.assessments);
    const linkedAssessmentIds = assessments
        .filter(a => linkedPropertyIds.includes(a.propertyId))
        .map(a => a.id);

    saveData(DB_KEYS.owners, owners.filter(o => o.id !== ownerId));
    saveData(DB_KEYS.properties, properties.filter(p => p.ownerId !== ownerId));
    saveData(DB_KEYS.assessments, assessments.filter(a => !linkedPropertyIds.includes(a.propertyId)));
    saveData(
        DB_KEYS.payments,
        getData(DB_KEYS.payments).filter(pay => !linkedAssessmentIds.includes(pay.assessmentId))
    );

    showToast("Owner deleted.");
    renderAdminAll();
}

function renderOwners() {
    const table = document.getElementById("ownersTable");
    if (!table) return;

    const owners = getData(DB_KEYS.owners);
    const properties = getData(DB_KEYS.properties);
    const search = document.getElementById("ownerSearch")?.value.toLowerCase() || "";

    const filtered = owners.filter(owner =>
        owner.id.toLowerCase().includes(search) ||
        owner.name.toLowerCase().includes(search) ||
        owner.phone.includes(search)
    );

    if (filtered.length === 0) {
        table.innerHTML = `
            <tr>
                <td colspan="7" class="empty-cell">
                    ${owners.length === 0 ? "No property owners registered yet." : "No matching property owners found."}
                </td>
            </tr>
        `;
        return;
    }

    table.innerHTML = filtered.map(owner => {
        const propertyCount = properties.filter(p => p.ownerId === owner.id).length;

        return `
            <tr>
                <td><strong>${escapeHtml(owner.id)}</strong></td>
                <td>${escapeHtml(owner.name)}</td>
                <td>${escapeHtml(owner.phone)}</td>
                <td>${escapeHtml(owner.email)}</td>
                <td>${escapeHtml(owner.address)}</td>
                <td><span class="status partial">${propertyCount}</span></td>
                <td>
                    <div class="action-group">
                        <button class="sm-btn edit-btn" onclick="editOwner('${escapeHtml(owner.id)}')">Edit</button>
                        <button class="sm-btn danger-btn" onclick="deleteOwner('${escapeHtml(owner.id)}')">Delete</button>
                    </div>
                </td>
            </tr>
        `;
    }).join("");
}


/* =========================================================
   ADMIN: PROPERTY MANAGEMENT
   ========================================================= */

function populateOwnerSelect() {
    const select = document.getElementById("propertyOwner");
    if (!select) return;

    const owners = getData(DB_KEYS.owners);

    select.innerHTML = `
        <option value="">Select Owner</option>
        ${owners.map(owner => `
            <option value="${escapeHtml(owner.id)}">
                ${escapeHtml(owner.id)} - ${escapeHtml(owner.name)}
            </option>
        `).join("")}
    `;
}

function editProperty(propertyId) {
    if (getData(DB_KEYS.owners).length === 0) {
        showToast("No property owners found.");
        return;
    }

    const property = getData(DB_KEYS.properties).find(p => p.id === propertyId);
    if (!property) return;

    populateOwnerSelect();
    document.getElementById("propertyId").value = property.id;
    document.getElementById("propertyOwner").value = property.ownerId;
    document.getElementById("propertyType").value = property.type;
    document.getElementById("propertyZone").value = property.zone;
    document.getElementById("propertyArea").value = property.area;
    document.getElementById("propertyAddress").value = property.address;
    setText("propertyModalTitle", "Edit Property");
    setText("propertySubmitBtn", "Update Property");

    document.getElementById("propertyModal").classList.add("show");
}

function saveProperty(event) {
    event.preventDefault();

    const properties = getData(DB_KEYS.properties);
    const id = document.getElementById("propertyId").value.trim();
    const ownerId = document.getElementById("propertyOwner").value;
    const type = document.getElementById("propertyType").value;
    const zone = document.getElementById("propertyZone").value;
    const area = Number(document.getElementById("propertyArea").value);
    const address = document.getElementById("propertyAddress").value.trim();

    if (!ownerId) {
        showToast("Please select an owner.");
        return;
    }

    if (area <= 0) {
        showToast("Area must be greater than zero.");
        return;
    }

    if (id) {
        const index = properties.findIndex(p => p.id === id);
        if (index === -1) return;
        properties[index] = { id, ownerId, type, zone, area, address };
        showToast("Property updated successfully.");
    } else {
        properties.push({
            id: generateId("P", properties),
            ownerId,
            type,
            zone,
            area,
            address
        });
        showToast("Property registered successfully.");
    }

    saveData(DB_KEYS.properties, properties);
    event.target.reset();
    closeModal("propertyModal");
    renderAdminAll();
}

function deleteProperty(propertyId) {
    const properties = getData(DB_KEYS.properties);
    const property = properties.find(p => p.id === propertyId);
    if (!property) return;

    const assessments = getData(DB_KEYS.assessments);
    const linkedAssessmentIds = assessments
        .filter(a => a.propertyId === propertyId)
        .map(a => a.id);

    const message = linkedAssessmentIds.length > 0
        ? `Delete property "${property.id}" and ${linkedAssessmentIds.length} linked assessment(s) (including payments)?`
        : `Are you sure you want to delete property "${property.id}"?`;

    if (!confirm(message)) return;

    saveData(DB_KEYS.properties, properties.filter(p => p.id !== propertyId));
    saveData(DB_KEYS.assessments, assessments.filter(a => a.propertyId !== propertyId));
    saveData(
        DB_KEYS.payments,
        getData(DB_KEYS.payments).filter(pay => !linkedAssessmentIds.includes(pay.assessmentId))
    );

    showToast("Property deleted.");
    renderAdminAll();
}

function renderProperties() {
    const table = document.getElementById("propertiesTable");
    if (!table) return;

    const properties = getData(DB_KEYS.properties);
    const owners = getData(DB_KEYS.owners);
    const search = document.getElementById("propertySearch")?.value.toLowerCase() || "";
    const filter = document.getElementById("propertyFilter")?.value || "";

    const filtered = properties.filter(property => {
        const owner = owners.find(o => o.id === property.ownerId);
        const matchesSearch =
            property.id.toLowerCase().includes(search) ||
            property.address.toLowerCase().includes(search) ||
            (owner && owner.name.toLowerCase().includes(search));
        const matchesFilter = !filter || property.type === filter;
        return matchesSearch && matchesFilter;
    });

    if (filtered.length === 0) {
        table.innerHTML = `
            <tr>
                <td colspan="7" class="empty-cell">
                    ${properties.length === 0 ? "No properties registered yet." : "No matching properties found."}
                </td>
            </tr>
        `;
        return;
    }

    table.innerHTML = filtered.map(property => {
        const owner = owners.find(o => o.id === property.ownerId);

        return `
            <tr>
                <td><strong>${escapeHtml(property.id)}</strong></td>
                <td>${owner ? escapeHtml(owner.name) : "Unknown"}</td>
                <td>${escapeHtml(property.type)}</td>
                <td>${escapeHtml(property.zone)}</td>
                <td>${Number(property.area).toLocaleString()} Sq.Ft</td>
                <td>${escapeHtml(property.address)}</td>
                <td>
                    <div class="action-group">
                        <button class="outline-btn sm-btn" onclick="createAssessmentFor('${escapeHtml(property.id)}')">Assess</button>
                        <button class="sm-btn edit-btn" onclick="editProperty('${escapeHtml(property.id)}')">Edit</button>
                        <button class="sm-btn danger-btn" onclick="deleteProperty('${escapeHtml(property.id)}')">Delete</button>
                    </div>
                </td>
            </tr>
        `;
    }).join("");
}


/* =========================================================
   ADMIN: ASSESSMENT MANAGEMENT
   ========================================================= */

function populatePropertySelect() {
    const select = document.getElementById("assessmentProperty");
    if (!select) return;

    const properties = getData(DB_KEYS.properties);

    select.innerHTML = `
        <option value="">Select Property</option>
        ${properties.map(property => `
            <option value="${escapeHtml(property.id)}">
                ${escapeHtml(property.id)} - ${escapeHtml(property.type)} - ${escapeHtml(property.zone)}
            </option>
        `).join("")}
    `;
}

function createAssessmentFor(propertyId) {
    openModal("assessmentModal");
    const select = document.getElementById("assessmentProperty");
    if (select) {
        select.value = propertyId;
        updateSlabPreview();
    }
}

function findApplicableSlab(property, year) {
    return getData(DB_KEYS.slabs).find(slab =>
        slab.type === property.type &&
        slab.zone === property.zone &&
        Number(slab.year) === Number(year)
    );
}

function updateSlabPreview() {
    const propertyId = document.getElementById("assessmentProperty").value;
    const year = Number(document.getElementById("assessmentYear").value);
    const preview = document.getElementById("slabPreview");
    const property = getData(DB_KEYS.properties).find(p => p.id === propertyId);

    if (!property) {
        preview.textContent = "Select a property to view applicable tax slab.";
        return;
    }

    const slab = findApplicableSlab(property, year);
    if (!slab) {
        preview.innerHTML = "⚠ No matching Tax Slab found for this property and year.";
        return;
    }

    const estimatedTax = property.area * slab.rate;

    preview.innerHTML = `
        <strong>Applicable Tax Slab: ${escapeHtml(slab.id)}</strong><br>
        Property Type: ${escapeHtml(slab.type)}<br>
        Zone: ${escapeHtml(slab.zone)}<br>
        Rate: ₹${Number(slab.rate).toFixed(2)} / Sq.Ft<br>
        Penalty Rate: ${Number(slab.penalty)}%<br>
        Estimated Annual Tax: <strong>${formatMoney(estimatedTax)}</strong>
    `;
}

function editAssessment(assessmentId) {
    const assessment = getData(DB_KEYS.assessments).find(a => a.id === assessmentId);
    if (!assessment) return;

    populatePropertySelect();
    document.getElementById("assessmentId").value = assessment.id;
    document.getElementById("assessmentProperty").value = assessment.propertyId;
    document.getElementById("assessmentYear").value = assessment.year;
    setText("assessmentModalTitle", "Edit Tax Assessment");
    setText("assessmentSubmitBtn", "Update Assessment");
    updateSlabPreview();

    document.getElementById("assessmentModal").classList.add("show");
}

function saveAssessment(event) {
    event.preventDefault();

    const assessments = getData(DB_KEYS.assessments);
    const id = document.getElementById("assessmentId").value.trim();
    const propertyId = document.getElementById("assessmentProperty").value;
    const year = Number(document.getElementById("assessmentYear").value);
    const property = getData(DB_KEYS.properties).find(p => p.id === propertyId);

    if (!property) {
        showToast("Please select a valid property.");
        return;
    }

    const slab = findApplicableSlab(property, year);
    if (!slab) {
        showToast("No Tax Slab exists for this property and year.");
        return;
    }

    const duplicate = assessments.some(
        a => a.propertyId === propertyId && Number(a.year) === year && a.id !== id
    );
    if (duplicate) {
        showToast("Assessment already exists for this property and year.");
        return;
    }

    const tax = property.area * Number(slab.rate);

    if (id) {
        const index = assessments.findIndex(a => a.id === id);
        if (index === -1) return;
        assessments[index] = {
            id,
            propertyId,
            slabId: slab.id,
            year,
            tax
        };
        showToast("Tax assessment updated successfully.");
    } else {
        assessments.push({
            id: generateId("A", assessments),
            propertyId,
            slabId: slab.id,
            year,
            tax
        });
        showToast("Tax assessment created successfully.");
    }

    saveData(DB_KEYS.assessments, assessments);
    event.target.reset();
    document.getElementById("assessmentYear").value = 2026;
    closeModal("assessmentModal");
    renderAdminAll();
}

function deleteAssessment(assessmentId) {
    const assessments = getData(DB_KEYS.assessments);
    const assessment = assessments.find(a => a.id === assessmentId);
    if (!assessment) return;

    const payments = getData(DB_KEYS.payments);
    const linkedPayments = payments.filter(p => p.assessmentId === assessmentId);

    const message = linkedPayments.length > 0
        ? `Delete assessment "${assessment.id}" and its ${linkedPayments.length} recorded payment(s)?`
        : `Are you sure you want to delete assessment "${assessment.id}"?`;

    if (!confirm(message)) return;

    saveData(DB_KEYS.assessments, assessments.filter(a => a.id !== assessmentId));
    saveData(DB_KEYS.payments, payments.filter(p => p.assessmentId !== assessmentId));

    showToast("Assessment deleted.");
    renderAdminAll();
}

function getPaidAmount(assessmentId) {
    return getData(DB_KEYS.payments)
        .filter(p => p.assessmentId === assessmentId)
        .reduce((sum, p) => sum + Number(p.amount), 0);
}

function renderAssessments() {
    const table = document.getElementById("assessmentsTable");
    if (!table) return;

    const assessments = getData(DB_KEYS.assessments);
    const properties = getData(DB_KEYS.properties);
    const owners = getData(DB_KEYS.owners);
    const slabs = getData(DB_KEYS.slabs);

    if (assessments.length === 0) {
        table.innerHTML = `
            <tr>
                <td colspan="10" class="empty-cell">No tax assessments created yet.</td>
            </tr>
        `;
        return;
    }

    table.innerHTML = assessments.map(assessment => {
        const property = properties.find(p => p.id === assessment.propertyId);
        const owner = property ? owners.find(o => o.id === property.ownerId) : null;
        const slab = slabs.find(s => s.id === assessment.slabId);
        const paid = getPaidAmount(assessment.id);
        const outstanding = Math.max(0, Number(assessment.tax) - paid);
        const status = outstanding <= 0 ? "paid" : paid > 0 ? "partial" : "pending";

        return `
            <tr>
                <td><strong>${escapeHtml(assessment.id)}</strong></td>
                <td>${escapeHtml(assessment.propertyId)}</td>
                <td>${owner ? escapeHtml(owner.name) : "Unknown"}</td>
                <td>${assessment.year}</td>
                <td>${slab ? escapeHtml(slab.id) : "-"}</td>
                <td>${formatMoney(assessment.tax)}</td>
                <td>${formatMoney(paid)}</td>
                <td>${formatMoney(outstanding)}</td>
                <td><span class="status ${status}">${status.toUpperCase()}</span></td>
                <td>
                    <div class="action-group">
                        <button class="sm-btn edit-btn" onclick="editAssessment('${escapeHtml(assessment.id)}')">Edit</button>
                        <button class="sm-btn danger-btn" onclick="deleteAssessment('${escapeHtml(assessment.id)}')">Delete</button>
                    </div>
                </td>
            </tr>
        `;
    }).join("");
}


/* =========================================================
   ADMIN: TAX SLAB MANAGEMENT
   ========================================================= */

function editSlab(slabId) {
    const slab = getData(DB_KEYS.slabs).find(s => s.id === slabId);
    if (!slab) return;

    document.getElementById("slabId").value = slab.id;
    document.getElementById("slabType").value = slab.type;
    document.getElementById("slabZone").value = slab.zone;
    document.getElementById("slabRate").value = slab.rate;
    document.getElementById("slabPenalty").value = slab.penalty;
    document.getElementById("slabYear").value = slab.year;
    setText("slabModalTitle", "Edit Tax Slab");

    document.getElementById("slabModal").classList.add("show");
}

function saveSlab(event) {
    event.preventDefault();

    const slabs = getData(DB_KEYS.slabs);
    const id = document.getElementById("slabId").value.trim();
    const type = document.getElementById("slabType").value;
    const zone = document.getElementById("slabZone").value;
    const rate = Number(document.getElementById("slabRate").value);
    const penalty = Number(document.getElementById("slabPenalty").value);
    const year = Number(document.getElementById("slabYear").value);

    const duplicate = slabs.some(
        s => s.type === type && s.zone === zone && Number(s.year) === year && s.id !== id
    );
    if (duplicate) {
        showToast("A Tax Slab already exists for this type, zone and year.");
        return;
    }

    if (id) {
        const index = slabs.findIndex(s => s.id === id);
        if (index === -1) return;
        slabs[index] = { id, type, zone, rate, penalty, year };
        showToast("Tax slab updated successfully.");
    } else {
        slabs.push({
            id: generateId("TS", slabs),
            type,
            zone,
            rate,
            penalty,
            year
        });
        showToast("Tax slab added successfully.");
    }

    saveData(DB_KEYS.slabs, slabs);
    event.target.reset();
    closeModal("slabModal");
    renderAdminAll();
}

function deleteSlab(slabId) {
    const slabs = getData(DB_KEYS.slabs);
    const slab = slabs.find(s => s.id === slabId);
    if (!slab) return;

    const inUse = getData(DB_KEYS.assessments).some(a => a.slabId === slabId);
    if (inUse) {
        showToast("Cannot delete a tax slab used by existing assessments.");
        return;
    }

    if (!confirm(`Are you sure you want to delete tax slab "${slab.id}"?`)) return;

    saveData(DB_KEYS.slabs, slabs.filter(s => s.id !== slabId));
    showToast("Tax slab deleted.");
    renderAdminAll();
}

function renderSlabs() {
    const table = document.getElementById("slabsTable");
    if (!table) return;

    const slabs = getData(DB_KEYS.slabs);

    if (slabs.length === 0) {
        table.innerHTML = `
            <tr>
                <td colspan="7" class="empty-cell">No tax slabs configured.</td>
            </tr>
        `;
        return;
    }

    table.innerHTML = slabs.map(slab => `
        <tr>
            <td><strong>${escapeHtml(slab.id)}</strong></td>
            <td>${escapeHtml(slab.type)}</td>
            <td>${escapeHtml(slab.zone)}</td>
            <td>₹${Number(slab.rate).toFixed(2)}</td>
            <td>${Number(slab.penalty).toFixed(2)}%</td>
            <td>${slab.year}</td>
            <td>
                <div class="action-group">
                    <button class="sm-btn edit-btn" onclick="editSlab('${escapeHtml(slab.id)}')">Edit</button>
                    <button class="sm-btn danger-btn" onclick="deleteSlab('${escapeHtml(slab.id)}')">Delete</button>
                </div>
            </td>
        </tr>
    `).join("");
}


/* =========================================================
   ADMIN: PAYMENT MANAGEMENT
   ========================================================= */

function populateAssessmentSelect() {
    const select = document.getElementById("paymentAssessment");
    if (!select) return;

    const assessments = getData(DB_KEYS.assessments);

    select.innerHTML = `
        <option value="">Select Assessment</option>
        ${assessments.map(a => {
            const outstanding = Number(a.tax) - getPaidAmount(a.id);
            if (outstanding <= 0) return "";
            return `
                <option value="${escapeHtml(a.id)}">
                    ${escapeHtml(a.id)} - ${escapeHtml(a.propertyId)} - ${formatMoney(outstanding)} outstanding
                </option>
            `;
        }).join("")}
    `;
}

function updatePaymentBalance() {
    const assessmentId = document.getElementById("paymentAssessment").value;
    const input = document.getElementById("paymentBalance");

    if (!assessmentId) {
        input.value = "₹0";
        return;
    }

    const assessment = getData(DB_KEYS.assessments).find(a => a.id === assessmentId);
    if (!assessment) {
        input.value = "₹0";
        return;
    }

    const outstanding = Math.max(0, Number(assessment.tax) - getPaidAmount(assessment.id));
    input.value = formatMoney(outstanding);
}

function recordPayment(event) {
    event.preventDefault();

    const assessmentId = document.getElementById("paymentAssessment").value;
    const amount = Number(document.getElementById("paymentAmount").value);
    const method = document.getElementById("paymentMethod").value;

    const assessment = getData(DB_KEYS.assessments).find(a => a.id === assessmentId);
    if (!assessment) {
        showToast("Invalid assessment.");
        return;
    }

    const outstanding = Number(assessment.tax) - getPaidAmount(assessmentId);

    if (amount <= 0) {
        showToast("Payment amount must be greater than zero.");
        return;
    }

    if (amount > outstanding) {
        showToast("Payment cannot exceed outstanding balance.");
        return;
    }

    const payments = getData(DB_KEYS.payments);
    payments.push({
        id: generateId("PAY", payments),
        assessmentId,
        propertyId: assessment.propertyId,
        date: new Date().toISOString().split("T")[0],
        amount,
        method
    });

    saveData(DB_KEYS.payments, payments);
    event.target.reset();
    closeModal("paymentModal");
    showToast("Payment recorded successfully.");
    renderAdminAll();
}

function deletePayment(paymentId) {
    const payments = getData(DB_KEYS.payments);
    const payment = payments.find(p => p.id === paymentId);
    if (!payment) return;

    if (!confirm(`Are you sure you want to delete payment "${payment.id}"?`)) return;

    saveData(DB_KEYS.payments, payments.filter(p => p.id !== paymentId));
    showToast("Payment deleted.");
    renderAdminAll();
}

function renderPayments() {
    const table = document.getElementById("paymentsTable");
    if (!table) return;

    const payments = getData(DB_KEYS.payments);

    if (payments.length === 0) {
        table.innerHTML = `
            <tr>
                <td colspan="7" class="empty-cell">No payments recorded yet.</td>
            </tr>
        `;
        return;
    }

    table.innerHTML = payments.map(payment => `
        <tr>
            <td><strong>${escapeHtml(payment.id)}</strong></td>
            <td>${escapeHtml(payment.assessmentId)}</td>
            <td>${escapeHtml(payment.propertyId)}</td>
            <td>${escapeHtml(payment.date)}</td>
            <td>${formatMoney(payment.amount)}</td>
            <td>${escapeHtml(payment.method)}</td>
            <td>
                <button class="sm-btn danger-btn" onclick="deletePayment('${escapeHtml(payment.id)}')">Delete</button>
            </td>
        </tr>
    `).join("");
}


/* =========================================================
   ADMIN: PENDING DUES, DASHBOARD & REPORTS
   ========================================================= */

function calculatePenaltyForAssessment(assessment) {
    const outstanding = Math.max(0, Number(assessment.tax) - getPaidAmount(assessment.id));
    if (outstanding <= 0) return 0;

    const slab = getData(DB_KEYS.slabs).find(s => s.id === assessment.slabId);
    if (!slab) return 0;

    return outstanding * Number(slab.penalty) / 100;
}

function calculatePenalties() {
    const assessments = getData(DB_KEYS.assessments);
    let totalPenalty = 0;
    let pendingCount = 0;

    assessments.forEach(assessment => {
        const outstanding = Math.max(0, Number(assessment.tax) - getPaidAmount(assessment.id));
        if (outstanding > 0) {
            pendingCount++;
            totalPenalty += calculatePenaltyForAssessment(assessment);
        }
    });

    renderDues();

    if (pendingCount === 0) {
        showToast("No pending dues to calculate penalties for.");
    } else {
        showToast(`Penalties calculated for ${pendingCount} pending assessment(s): ${formatMoney(totalPenalty)}`);
    }
}

function renderDues() {
    const table = document.getElementById("duesTable");
    if (!table) return;

    const assessments = getData(DB_KEYS.assessments);
    const properties = getData(DB_KEYS.properties);
    const owners = getData(DB_KEYS.owners);

    let totalDue = 0;
    let totalPenalty = 0;
    let pending = 0;

    const rows = assessments.map(assessment => {
        const property = properties.find(p => p.id === assessment.propertyId);
        const owner = property ? owners.find(o => o.id === property.ownerId) : null;
        const paid = getPaidAmount(assessment.id);
        const outstanding = Math.max(0, Number(assessment.tax) - paid);
        const penalty = calculatePenaltyForAssessment(assessment);
        const total = outstanding + penalty;

        if (outstanding <= 0) return "";

        pending++;
        totalDue += outstanding;
        totalPenalty += penalty;

        return `
            <tr>
                <td><strong>${escapeHtml(assessment.propertyId)}</strong></td>
                <td>${owner ? escapeHtml(owner.name) : "Unknown"}</td>
                <td>${assessment.year}</td>
                <td>${formatMoney(assessment.tax)}</td>
                <td>${formatMoney(paid)}</td>
                <td>${formatMoney(penalty)}</td>
                <td><strong>${formatMoney(total)}</strong></td>
            </tr>
        `;
    }).join("");

    table.innerHTML = rows || `
        <tr>
            <td colspan="7" class="empty-cell">No pending dues.</td>
        </tr>
    `;

    setText("duesAmount", formatMoney(totalDue));
    setText("pendingCount", pending);
    setText("penaltyAmount", formatMoney(totalPenalty));
}

function updateDashboard() {
    const owners = getData(DB_KEYS.owners);
    const properties = getData(DB_KEYS.properties);
    const assessments = getData(DB_KEYS.assessments);
    const payments = getData(DB_KEYS.payments);

    const totalTax = assessments.reduce((sum, a) => sum + Number(a.tax), 0);
    const totalPayments = payments.reduce((sum, p) => sum + Number(p.amount), 0);
    const totalDues = assessments.reduce(
        (sum, a) => sum + Math.max(0, Number(a.tax) - getPaidAmount(a.id)),
        0
    );

    setText("totalOwners", owners.length);
    setText("totalProperties", properties.length);
    setText("totalAssessments", assessments.length);
    setText("totalTax", formatMoney(totalTax));
    setText("totalPayments", formatMoney(totalPayments));
    setText("totalDues", formatMoney(totalDues));

    renderRecentAssessments();
    updateReports();
}

function renderRecentAssessments() {
    const table = document.getElementById("recentAssessments");
    if (!table) return;

    const recent = [...getData(DB_KEYS.assessments)].reverse().slice(0, 5);

    if (recent.length === 0) {
        table.innerHTML = `
            <tr>
                <td colspan="5" class="empty-cell">No assessments available yet.</td>
            </tr>
        `;
        return;
    }

    table.innerHTML = recent.map(assessment => {
        const paid = getPaidAmount(assessment.id);
        const outstanding = Math.max(0, Number(assessment.tax) - paid);
        const status = outstanding <= 0 ? "paid" : paid > 0 ? "partial" : "pending";

        return `
            <tr>
                <td><strong>${escapeHtml(assessment.id)}</strong></td>
                <td>${escapeHtml(assessment.propertyId)}</td>
                <td>${assessment.year}</td>
                <td>${formatMoney(assessment.tax)}</td>
                <td><span class="status ${status}">${status.toUpperCase()}</span></td>
            </tr>
        `;
    }).join("");
}

function updateReports() {
    const properties = getData(DB_KEYS.properties);
    const assessments = getData(DB_KEYS.assessments);
    const payments = getData(DB_KEYS.payments);

    const tax = assessments.reduce((sum, a) => sum + Number(a.tax), 0);
    const collection = payments.reduce((sum, p) => sum + Number(p.amount), 0);
    const outstanding = assessments.reduce(
        (sum, a) => sum + Math.max(0, Number(a.tax) - getPaidAmount(a.id)),
        0
    );

    const percentage = tax > 0 ? Math.min(100, (collection / tax) * 100) : 0;

    setText("reportProperties", properties.length);
    setText("reportTax", formatMoney(tax));
    setText("reportCollection", formatMoney(collection));
    setText("reportOutstanding", formatMoney(outstanding));
    setText("collectionPercentage", percentage.toFixed(1) + "%");

    const progress = document.getElementById("collectionProgress");
    if (progress) {
        progress.style.width = percentage + "%";
    }
}

function renderAdminAll() {
    renderOwners();
    renderProperties();
    renderAssessments();
    renderSlabs();
    renderPayments();
    renderDues();
    updateDashboard();
}


/* =========================================================
   USER PORTAL DATA HELPERS & RENDERERS
   ========================================================= */

function getUserProperties() {
    const owner = getLoggedInOwner();
    if (!owner) return [];
    return getData(DB_KEYS.properties).filter(p => p.ownerId === owner.id);
}

function getUserAssessments() {
    const propertyIds = getUserProperties().map(p => p.id);
    return getData(DB_KEYS.assessments).filter(a => propertyIds.includes(a.propertyId));
}

function getUserPayments() {
    const assessmentIds = getUserAssessments().map(a => a.id);
    return getData(DB_KEYS.payments).filter(p => assessmentIds.includes(p.assessmentId));
}

function renderUserDashboard() {
    const properties = getUserProperties();
    const assessments = getUserAssessments();
    const payments = getUserPayments();

    const totalTax = assessments.reduce((sum, a) => sum + Number(a.tax), 0);
    const totalPayments = payments.reduce((sum, p) => sum + Number(p.amount), 0);
    const totalDues = assessments.reduce(
        (sum, a) => sum + Math.max(0, Number(a.tax) - getPaidAmount(a.id)),
        0
    );

    setText("userTotalProperties", properties.length);
    setText("userTotalTax", formatMoney(totalTax));
    setText("userTotalPayments", formatMoney(totalPayments));
    setText("userTotalDues", formatMoney(totalDues));

    const table = document.getElementById("userRecentAssessments");
    if (!table) return;

    const recent = [...assessments].reverse().slice(0, 5);
    if (recent.length === 0) {
        table.innerHTML = `
            <tr>
                <td colspan="7" class="empty-cell">No tax assessments linked to your properties yet.</td>
            </tr>
        `;
        return;
    }

    table.innerHTML = recent.map(assessment => {
        const paid = getPaidAmount(assessment.id);
        const outstanding = Math.max(0, Number(assessment.tax) - paid);
        const status = outstanding <= 0 ? "paid" : paid > 0 ? "partial" : "pending";

        return `
            <tr>
                <td><strong>${escapeHtml(assessment.id)}</strong></td>
                <td>${escapeHtml(assessment.propertyId)}</td>
                <td>${assessment.year}</td>
                <td>${formatMoney(assessment.tax)}</td>
                <td>${formatMoney(paid)}</td>
                <td>${formatMoney(outstanding)}</td>
                <td><span class="status ${status}">${status.toUpperCase()}</span></td>
            </tr>
        `;
    }).join("");
}

function renderUserProperties() {
    const table = document.getElementById("userPropertiesTable");
    if (!table) return;

    const properties = getUserProperties();
    if (properties.length === 0) {
        table.innerHTML = `
            <tr>
                <td colspan="5" class="empty-cell">No properties registered under your account yet.</td>
            </tr>
        `;
        return;
    }

    table.innerHTML = properties.map(property => `
        <tr>
            <td><strong>${escapeHtml(property.id)}</strong></td>
            <td>${escapeHtml(property.type)}</td>
            <td>${escapeHtml(property.zone)}</td>
            <td>${Number(property.area).toLocaleString()} Sq.Ft</td>
            <td>${escapeHtml(property.address)}</td>
        </tr>
    `).join("");
}

function renderUserAssessments() {
    const table = document.getElementById("userAssessmentsTable");
    if (!table) return;

    const assessments = getUserAssessments();
    const slabs = getData(DB_KEYS.slabs);

    if (assessments.length === 0) {
        table.innerHTML = `
            <tr>
                <td colspan="9" class="empty-cell">No tax assessments available for your account.</td>
            </tr>
        `;
        return;
    }

    table.innerHTML = assessments.map(assessment => {
        const slab = slabs.find(s => s.id === assessment.slabId);
        const paid = getPaidAmount(assessment.id);
        const outstanding = Math.max(0, Number(assessment.tax) - paid);
        const status = outstanding <= 0 ? "paid" : paid > 0 ? "partial" : "pending";

        return `
            <tr>
                <td><strong>${escapeHtml(assessment.id)}</strong></td>
                <td>${escapeHtml(assessment.propertyId)}</td>
                <td>${assessment.year}</td>
                <td>${slab ? escapeHtml(slab.id) : "-"}</td>
                <td>${formatMoney(assessment.tax)}</td>
                <td>${formatMoney(paid)}</td>
                <td>${formatMoney(outstanding)}</td>
                <td><span class="status ${status}">${status.toUpperCase()}</span></td>
                <td>
                    ${outstanding > 0
                        ? `<button class="primary-btn sm-btn" onclick="openUserPaymentModal('${escapeHtml(assessment.id)}')">Pay Now</button>`
                        : `<span style="color:var(--success);font-weight:600;">Settled</span>`
                    }
                </td>
            </tr>
        `;
    }).join("");
}

function renderUserDues() {
    const table = document.getElementById("userDuesTable");
    if (!table) return;

    const assessments = getUserAssessments();
    let totalDue = 0;
    let totalPenalty = 0;
    let pending = 0;

    const rows = assessments.map(assessment => {
        const paid = getPaidAmount(assessment.id);
        const outstanding = Math.max(0, Number(assessment.tax) - paid);
        if (outstanding <= 0) return "";

        const penalty = calculatePenaltyForAssessment(assessment);
        pending++;
        totalDue += outstanding;
        totalPenalty += penalty;

        return `
            <tr>
                <td><strong>${escapeHtml(assessment.id)}</strong></td>
                <td>${escapeHtml(assessment.propertyId)}</td>
                <td>${assessment.year}</td>
                <td>${formatMoney(assessment.tax)}</td>
                <td>${formatMoney(paid)}</td>
                <td><strong>${formatMoney(outstanding)}</strong></td>
                <td>${formatMoney(penalty)}</td>
                <td>
                    <button class="primary-btn sm-btn" onclick="openUserPaymentModal('${escapeHtml(assessment.id)}')">
                        Pay Now
                    </button>
                </td>
            </tr>
        `;
    }).join("");

    table.innerHTML = rows || `
        <tr>
            <td colspan="8" class="empty-cell">No pending dues on your account.</td>
        </tr>
    `;

    setText("userDuesAmount", formatMoney(totalDue));
    setText("userPendingCount", pending);
    setText("userPenaltyAmount", formatMoney(totalPenalty));
}

function renderUserPayments() {
    const table = document.getElementById("userPaymentsTable");
    if (!table) return;

    const payments = getUserPayments();
    if (payments.length === 0) {
        table.innerHTML = `
            <tr>
                <td colspan="6" class="empty-cell">No payments recorded yet.</td>
            </tr>
        `;
        return;
    }

    table.innerHTML = payments.map(payment => `
        <tr>
            <td><strong>${escapeHtml(payment.id)}</strong></td>
            <td>${escapeHtml(payment.assessmentId)}</td>
            <td>${escapeHtml(payment.propertyId)}</td>
            <td>${escapeHtml(payment.date)}</td>
            <td>${formatMoney(payment.amount)}</td>
            <td>${escapeHtml(payment.method)}</td>
        </tr>
    `).join("");
}

function renderUserProfile() {
    const container = document.getElementById("userProfileDetails");
    const owner = getLoggedInOwner();
    if (!container || !owner) return;

    container.innerHTML = `
        <div class="profile-item">
            <span>Owner ID</span>
            <strong>${escapeHtml(owner.id)}</strong>
        </div>
        <div class="profile-item">
            <span>Full Name</span>
            <strong>${escapeHtml(owner.name)}</strong>
        </div>
        <div class="profile-item">
            <span>Phone Number</span>
            <strong>${escapeHtml(owner.phone)}</strong>
        </div>
        <div class="profile-item">
            <span>Email</span>
            <strong>${escapeHtml(owner.email)}</strong>
        </div>
        <div class="profile-item full">
            <span>Registered Address</span>
            <strong>${escapeHtml(owner.address)}</strong>
        </div>
    `;
}

function openUserPaymentModal(preselectedAssessmentId = "") {
    const pendingAssessments = getUserAssessments().filter(
        a => Number(a.tax) - getPaidAmount(a.id) > 0
    );

    if (pendingAssessments.length === 0) {
        showToast("You have no pending tax dues.");
        return;
    }

    const select = document.getElementById("userPaymentAssessment");
    select.innerHTML = `
        <option value="">Select Assessment</option>
        ${pendingAssessments.map(a => {
            const outstanding = Math.max(0, Number(a.tax) - getPaidAmount(a.id));
            return `
                <option value="${escapeHtml(a.id)}">
                    ${escapeHtml(a.id)} - ${escapeHtml(a.propertyId)} (${a.year}) - ${formatMoney(outstanding)} due
                </option>
            `;
        }).join("")}
    `;

    document.getElementById("userPaymentForm").reset();
    document.getElementById("userPaymentBalance").value = "₹0";

    if (preselectedAssessmentId) {
        select.value = preselectedAssessmentId;
        updateUserPaymentBalance();
    }

    document.getElementById("userPaymentModal").classList.add("show");
}

function updateUserPaymentBalance() {
    const assessmentId = document.getElementById("userPaymentAssessment").value;
    const balanceInput = document.getElementById("userPaymentBalance");
    const amountInput = document.getElementById("userPaymentAmount");

    if (!assessmentId) {
        balanceInput.value = "₹0";
        amountInput.removeAttribute("max");
        return;
    }

    const assessment = getUserAssessments().find(a => a.id === assessmentId);
    if (!assessment) {
        balanceInput.value = "₹0";
        return;
    }

    const outstanding = Math.max(0, Number(assessment.tax) - getPaidAmount(assessment.id));
    balanceInput.value = formatMoney(outstanding);
    amountInput.max = outstanding;
}

function submitUserPayment(event) {
    event.preventDefault();

    const assessmentId = document.getElementById("userPaymentAssessment").value;
    const amount = Number(document.getElementById("userPaymentAmount").value);
    const method = document.getElementById("userPaymentMethod").value;

    const assessment = getUserAssessments().find(a => a.id === assessmentId);
    if (!assessment) {
        showToast("Selected assessment is invalid for your account.");
        return;
    }

    const outstanding = Math.max(0, Number(assessment.tax) - getPaidAmount(assessmentId));

    if (amount <= 0) {
        showToast("Payment amount must be greater than zero.");
        return;
    }

    if (amount > outstanding) {
        showToast("Payment cannot exceed outstanding balance.");
        return;
    }

    const payments = getData(DB_KEYS.payments);
    payments.push({
        id: generateId("PAY", payments),
        assessmentId,
        propertyId: assessment.propertyId,
        date: new Date().toISOString().split("T")[0],
        amount,
        method
    });

    saveData(DB_KEYS.payments, payments);
    event.target.reset();
    closeModal("userPaymentModal");
    showToast("Payment completed successfully.");
    renderUserAll();
}

function renderUserAll() {
    renderUserDashboard();
    renderUserProperties();
    renderUserAssessments();
    renderUserDues();
    renderUserPayments();
    renderUserProfile();
}


/* =========================================================
   INITIALIZATION
   ========================================================= */

document.addEventListener("DOMContentLoaded", function() {
    initializeDatabase();

    const session = getSession();
    if (session?.role === "admin") {
        enterAdminPortal();
    } else if (session?.role === "user" && getLoggedInOwner()) {
        enterUserPortal();
    } else {
        logout();
    }
});
