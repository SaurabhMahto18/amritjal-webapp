import { useEffect, useState } from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";

const COLLAPSE_STORAGE_KEY = "amrit_jal_sidebar_collapsed_v1";

export default function AppShell(props) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try {
      return localStorage.getItem(COLLAPSE_STORAGE_KEY) === "true";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const handleSidebarToggle = (event) => {
      setSidebarCollapsed(Boolean(event.detail?.collapsed));
    };

    window.addEventListener("amrit-jal-sidebar-collapsed", handleSidebarToggle);
    return () => {
      window.removeEventListener("amrit-jal-sidebar-collapsed", handleSidebarToggle);
    };
  }, []);

  return (
    <div className="flex min-h-screen w-full bg-[#F4F5F8] text-[#20223A]">
      {/* DESKTOP FIXED SIDEBAR */}
      <div className="fixed inset-y-0 left-0 z-40 hidden lg:block">
        <Sidebar onLogout={props.onLogout} />
      </div>

      {/* MOBILE DRAWER */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 flex bg-slate-950/50 backdrop-blur-xs lg:hidden"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setMobileMenuOpen(false);
          }}
        >
          <div className="h-full w-[264px] max-w-[82vw]">
            <Sidebar
              onNavigate={() => setMobileMenuOpen(false)}
              onLogout={() => {
                setMobileMenuOpen(false);
                props.onLogout?.();
              }}
            />
          </div>
        </div>
      )}

      {/* MAIN CONTENT (SIDEBAR SQUEEZE HOTE HI FULL EXPAND HOGA) */}
      <div
        className={`flex min-w-0 flex-1 flex-col transition-[padding] duration-200 ease-in-out ${
          sidebarCollapsed ? "lg:pl-[76px]" : "lg:pl-[264px]"
        }`}
      >
        <Topbar {...props} onOpenMenu={() => setMobileMenuOpen(true)} />

        <main className="min-w-0 flex-1">
          {props.children || <Outlet />}
        </main>
      </div>
    </div>
  );
}
