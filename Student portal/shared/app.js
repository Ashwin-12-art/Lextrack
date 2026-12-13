// CLAT GUY Student Portal Common JS Library

document.addEventListener("DOMContentLoaded", () => {
    // 1. Session check
    const token = localStorage.getItem("token");
    const userJson = localStorage.getItem("user");

    // Bypass check for static local files review if needed, but in production redirect
    if (!token || !userJson) {
        // Only redirect if not already on the login page
        if (!window.location.pathname.includes("/Authentication/")) {
            console.warn("No authentication token found. Redirecting to student login.");
            window.location.href = "/Authentication/Student Login/index.html";
            return;
        }
    }

    const user = JSON.parse(userJson || "{}");
    if (user.role !== "student" && !window.location.pathname.includes("/Authentication/")) {
        console.warn("User role is not student. Redirecting to appropriate login.");
        window.location.href = "/Authentication/Student Login/index.html";
        return;
    }

    // 2. Inject Sidebar
    injectSidebar(user);
});

// Function to dynamically build and inject the sidebar layout
function injectSidebar(user) {
    const container = document.getElementById("sidebar-container");
    if (!container) return;

    const currentPath = window.location.pathname;
    
    // Check which item should be active
    const isActive = (path) => currentPath.includes(path) ? "active" : "";

    const userInitial = user.full_name ? user.full_name.charAt(0).toUpperCase() : "S";
    const userName = user.full_name || "CLAT Student";
    const userEmail = user.email || "student@clatguy.com";

    container.innerHTML = `
        <div class="sidebar">
            <div class="sidebar-brand">
                CLAT<span>GUY</span>
            </div>
            <ul class="sidebar-menu">
                <li>
                    <a href="/Student portal/Dashboard/index.html" class="sidebar-link ${isActive('/Dashboard/')}">
                        <svg viewBox="0 0 24 24">
                            <path stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                        </svg>
                        <span>Dashboard</span>
                    </a>
                </li>
                <li>
                    <a href="/Student portal/Daily planner/index.html" class="sidebar-link ${isActive('/Daily planner/')}">
                        <svg viewBox="0 0 24 24">
                            <path stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                        <span>Daily Planner</span>
                    </a>
                </li>
                <li>
                    <a href="/Student portal/Mock Reflection Mistakes Log/index.html" class="sidebar-link ${isActive('/Mock Reflection Mistakes Log/')}">
                        <svg viewBox="0 0 24 24">
                            <path stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                        <span>Mock Reflection</span>
                    </a>
                </li>
                <li>
                    <a href="/Student portal/Mistakes Log/index.html" class="sidebar-link ${isActive('/Mistakes Log/')}">
                        <svg viewBox="0 0 24 24">
                            <path stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                        </svg>
                        <span>Mistakes Log</span>
                    </a>
                </li>
                <li>
                    <a href="/Student portal/Progress Dashboard/index.html" class="sidebar-link ${isActive('/Progress Dashboard/')}">
                        <svg viewBox="0 0 24 24">
                            <path stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10a2 2 0 002 2h2a2 2 0 002-2V5a2 2 0 00-2-2h-2a2 2 0 00-2 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                        </svg>
                        <span>Progress Analytics</span>
                    </a>
                </li>
                <li>
                    <a href="/Student portal/Profile/index.html" class="sidebar-link ${isActive('/Profile/')}">
                        <svg viewBox="0 0 24 24">
                            <path stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                        </svg>
                        <span>My Profile</span>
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

// Global logout function
function handleLogout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.href = "/Authentication/Student Login/index.html";
}

// Secured Fetch Helper wrapper
async function fetchWithAuth(url, options = {}) {
    const token = localStorage.getItem("token");
    
    const headers = {
        "Content-Type": "application/json",
        ...(options.headers || {})
    };
    
    if (token) {
        headers["Authorization"] = `Bearer ${token}`;
    }
    
    const response = await fetch(url, {
        ...options,
        headers
    });
    
    if (response.status === 401 || response.status === 403) {
        console.warn("Session expired or invalid token. Redirecting to student login.");
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        window.location.href = "/Authentication/Student Login/index.html";
        throw new Error("Unauthorized access");
    }
    
    return response;
}

// Show temporary toast alert message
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
    
    setTimeout(() => {
        toast.style.display = "none";
    }, 3000);
}
