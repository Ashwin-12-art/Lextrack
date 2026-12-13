// CLAT GUY Mentor Portal Common JS Library

document.addEventListener("DOMContentLoaded", () => {
    // 1. Session check
    const token = localStorage.getItem("token");
    const userJson = localStorage.getItem("user");

    if (!token || !userJson) {
        if (!window.location.pathname.includes("/Authentication/")) {
            console.warn("No authentication token found. Redirecting to mentor login.");
            window.location.href = "/Authentication/Mentor Login/index.html";
            return;
        }
    }

    const user = JSON.parse(userJson || "{}");
    if (user.role !== "mentor" && user.role !== "admin" && !window.location.pathname.includes("/Authentication/")) {
        console.warn("User role is not authorized. Redirecting to mentor login.");
        window.location.href = "/Authentication/Mentor Login/index.html";
        return;
    }

    // 2. Inject Sidebar
    injectSidebar(user);
});

function injectSidebar(user) {
    const container = document.getElementById("sidebar-container");
    if (!container) return;

    const currentPath = window.location.pathname;
    const isActive = (path) => currentPath.includes(path) ? "active" : "";

    const userInitial = user.full_name ? user.full_name.charAt(0).toUpperCase() : "M";
    const userName = user.full_name || "Mentor Account";
    const userEmail = user.email || "mentor@clatguy.com";

    container.innerHTML = `
        <div class="sidebar">
            <div class="sidebar-brand">
                CLAT<span>GUY</span>
            </div>
            <ul class="sidebar-menu">
                <li>
                    <a href="/Mentor portal/Dashboard/index.html" class="sidebar-link ${isActive('/Dashboard/')}">
                        <svg viewBox="0 0 24 24">
                            <path stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                        <span>Student Directory</span>
                    </a>
                </li>
                <li>
                    <a href="/Mentor portal/Student managment/index.html" class="sidebar-link ${isActive('/Student%20managment/')}">
                        <svg viewBox="0 0 24 24">
                            <path stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                        </svg>
                        <span>Student Management</span>
                    </a>
                </li>
                <li>
                    <a href="/Mentor portal/Analytics Dashboard/index.html" class="sidebar-link ${isActive('/Analytics%20Dashboard/')}">
                        <svg viewBox="0 0 24 24">
                            <path stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" d="M16 8v8m-4-5v5m-4-2v2M2 12C2 6.477 6.477 2 12 2s10 4.477 10 10-4.477 10-10 10S2 17.523 2 12z" />
                        </svg>
                        <span>Batch Analytics</span>
                    </a>
                </li>
                <li>
                    <a href="/Mentor portal/Reports/index.html" class="sidebar-link ${isActive('/Reports/')}">
                        <svg viewBox="0 0 24 24">
                            <path stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-5a2 2 0 00-2-2H9a2 2 0 00-2 2v5a2 2 0 002 2zm3-11V3a1 1 0 011-1h2a1 1 0 011 1v3h-4z" />
                        </svg>
                        <span>Reports Overview</span>
                    </a>
                </li>
            </ul>
            <div class="sidebar-user">
                <div class="user-info">
                    <div class="user-avatar">${userInitial}</div>
                    <div class="user-details">
                        <div class="user-name">${userName}</div>
                        <div class="user-role">${userEmail}</div>
                    </div>
                </div>
                <button onclick="handleLogout()" class="logout-btn">
                    <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" style="width:16px; height:16px;">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/>
                    </svg>
                    <span>Sign Out</span>
                </button>
            </div>
        </div>
    `;
}

function handleLogout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.href = "/Authentication/Mentor Login/index.html";
}

async function fetchWithAuth(url, options = {}) {
    const token = localStorage.getItem("token");
    const headers = {
        "Content-Type": "application/json",
        ...(options.headers || {})
    };
    if (token) {
        headers["Authorization"] = `Bearer ${token}`;
    }
    const response = await fetch(url, { ...options, headers });
    if (response.status === 401 || response.status === 403) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        window.location.href = "/Authentication/Mentor Login/index.html";
        throw new Error("Unauthorized");
    }
    return response;
}

function showToast(message, type = "success") {
    let toast = document.getElementById("toast-alert");
    if (!toast) {
        toast = document.createElement("div");
        toast.id = "toast-alert";
        toast.className = "toast-msg";
        document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.style.display = "block";
    toast.style.backgroundColor = type === "success" ? "#27AE60" : "#C0392B";
    setTimeout(() => { toast.style.display = "none"; }, 3000);
}
