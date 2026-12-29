import { useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { useVault } from "@/context/VaultContext";
import { LayoutDashboard, Upload, FileText, Share2, Users, RefreshCw, ShieldAlert, Settings, LogOut, Shield, Menu, X } from "lucide-react";
import WalletStatus from "@/components/WalletStatus";

const NAV_ITEMS = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/upload", label: "Upload", icon: Upload },
  { to: "/documents", label: "Documents", icon: FileText },
  { to: "/sharing", label: "Sharing", icon: Share2 },
  { to: "/members", label: "Members", icon: Users },
  { to: "/recovery", label: "Recovery", icon: RefreshCw },
  { to: "/alerts", label: "Alerts", icon: ShieldAlert },
  { to: "/settings", label: "Settings", icon: Settings },
];

const AppLayout = ({ children }: { children: React.ReactNode }) => {
  const { logout, familyName, userRole, userName, pendingMembers, alerts, isSyncing, lastSyncedAt, refreshData } = useVault();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const visibleNav = userRole === "member"
    ? NAV_ITEMS.filter(i => ["/dashboard", "/documents", "/settings"].includes(i.to))
    : NAV_ITEMS;

  const syncedTimeLabel = lastSyncedAt
    ? new Date(lastSyncedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })
    : "Connecting...";

  const sidebarContent = (
    <>
      <div className="flex flex-col items-center px-5 pt-6 pb-3">
        <img src="/kudumba-logo.png" alt="Kudumba Vault" className="h-20 w-auto object-contain mb-1" />
        <p className="text-[11px] text-[hsl(var(--sidebar-foreground))]/60">{familyName || "Family Vault"}</p>
      </div>
      <div className="flex justify-end px-3 pb-1 lg:hidden">
        <button onClick={() => setSidebarOpen(false)} className="rounded-lg p-1.5 hover:bg-[hsl(var(--sidebar-accent))]">
          <X className="h-5 w-5" />
        </button>
      </div>
      <nav className="flex-1 space-y-0.5 px-3 py-2">
        {visibleNav.map(item => {
          const active = location.pathname === item.to;
          const badgeCount =
            item.to === "/members" && userRole === "owner" ? pendingMembers.length :
            item.to === "/alerts" ? alerts.length : 0;
          return (
            <NavLink key={item.to} to={item.to} onClick={() => setSidebarOpen(false)} className={`flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${active ? "bg-[hsl(var(--sidebar-accent))] text-[hsl(var(--sidebar-primary))]" : "text-[hsl(var(--sidebar-foreground))]/70 hover:bg-[hsl(var(--sidebar-accent))] hover:text-[hsl(var(--sidebar-foreground))]"}`}>
              <span className="flex items-center gap-3">
                <item.icon className="h-4.5 w-4.5" />
                {item.label}
              </span>
              {badgeCount > 0 && (
                <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-semibold text-primary">
                  {badgeCount}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>
      <div className="border-t border-[hsl(var(--sidebar-border))] p-3 space-y-2">
        <div className="flex items-center justify-between rounded-lg bg-[hsl(var(--sidebar-accent))]/60 px-3 py-1.5 text-[11px]">
          <span className="flex items-center gap-1.5 text-[hsl(var(--sidebar-foreground))]/80">
            <span className={`h-2 w-2 rounded-full ${isSyncing ? "animate-pulse bg-amber-400" : "bg-emerald-500"}`} />
            {isSyncing ? "Syncing..." : `Live · ${syncedTimeLabel}`}
          </span>
          <button
            type="button"
            onClick={() => refreshData()}
            disabled={isSyncing}
            title="Sync now"
            aria-label="Sync vault data now"
            className="rounded p-1 text-[hsl(var(--sidebar-foreground))]/70 hover:bg-[hsl(var(--sidebar-accent))] hover:text-[hsl(var(--sidebar-foreground))] disabled:opacity-50"
          >
            <RefreshCw className={`h-3 w-3 ${isSyncing ? "animate-spin" : ""}`} />
          </button>
        </div>
        <WalletStatus />
        <div className="rounded-lg bg-[hsl(var(--sidebar-accent))] px-3 py-2">
          <p className="text-xs font-medium">Logged in as</p>
          <p className="text-[11px] text-[hsl(var(--sidebar-foreground))]/60">{userName || "User"} ({userRole === "owner" ? "Owner" : "Member"})</p>
        </div>
        <button onClick={logout} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-[hsl(var(--sidebar-foreground))]/60 hover:bg-[hsl(var(--sidebar-accent))] hover:text-[hsl(var(--sidebar-foreground))]">
          <LogOut className="h-4 w-4" /> Sign Out
        </button>
      </div>
    </>
  );

  return (
    <div className="flex min-h-screen">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar - desktop: always visible, mobile: slide-in */}
      <aside className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col overflow-y-auto bg-[hsl(var(--sidebar-background))] text-[hsl(var(--sidebar-foreground))] transition-transform duration-300 ease-in-out lg:z-30 lg:w-60 lg:translate-x-0 ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}`}>
        {sidebarContent}
      </aside>

      {/* Main content */}
      <main className="flex-1 lg:ml-60">
        {/* Mobile top bar */}
        <div className="sticky top-0 z-20 flex items-center gap-3 border-b bg-background/95 px-4 py-3 backdrop-blur lg:hidden">
          <button onClick={() => setSidebarOpen(true)} className="rounded-lg p-1.5 hover:bg-muted">
            <Menu className="h-5 w-5" />
          </button>
          <div className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-primary" />
            <span className="text-sm font-bold">Family Vault</span>
          </div>
        </div>
        <div className="p-4 sm:p-6 lg:p-8">{children}</div>
      </main>
    </div>
  );
};

export default AppLayout;
