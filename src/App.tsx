import { Suspense, lazy } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createBrowserRouter, RouterProvider, Navigate } from "react-router-dom";
import { VaultProvider, useVault } from "@/context/VaultContext";
import { BlockchainProvider } from "@/context/BlockchainContext";
import AppLayout from "@/components/AppLayout";
import LoginPage from "@/pages/LoginPage";

const DashboardPage = lazy(() => import("@/pages/DashboardPage"));
const UploadPage = lazy(() => import("@/pages/UploadPage"));
const DocumentsPage = lazy(() => import("@/pages/DocumentsPage"));
const SharingPage = lazy(() => import("@/pages/SharingPage"));
const MembersPage = lazy(() => import("@/pages/MembersPage"));
const RecoveryPage = lazy(() => import("@/pages/RecoveryPage"));
const AlertsPage = lazy(() => import("@/pages/AlertsPage"));
const SettingsPage = lazy(() => import("@/pages/SettingsPage"));
const NotFound = lazy(() => import("@/pages/NotFound"));

const PageLoader = () => (
  <div className="flex min-h-screen items-center justify-center">
    <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
  </div>
);

const queryClient = new QueryClient();

const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { isLoggedIn, loading } = useVault();
  if (loading) return <PageLoader />;
  if (!isLoggedIn) return <Navigate to="/login" replace />;
  return (
    <AppLayout>
      <Suspense fallback={<PageLoader />}>{children}</Suspense>
    </AppLayout>
  );
};

const LoginGuard = () => {
  const { isLoggedIn, loading } = useVault();
  if (loading) return <PageLoader />;
  if (isLoggedIn) return <Navigate to="/dashboard" replace />;
  return <LoginPage />;
};

const router = createBrowserRouter([
  {
    path: "/login",
    element: <LoginGuard />,
  },
  {
    path: "/",
    element: <Navigate to="/login" replace />,
  },
  {
    path: "/dashboard",
    element: <ProtectedRoute><DashboardPage /></ProtectedRoute>,
  },
  {
    path: "/upload",
    element: <ProtectedRoute><UploadPage /></ProtectedRoute>,
  },
  {
    path: "/documents",
    element: <ProtectedRoute><DocumentsPage /></ProtectedRoute>,
  },
  {
    path: "/sharing",
    element: <ProtectedRoute><SharingPage /></ProtectedRoute>,
  },
  {
    path: "/members",
    element: <ProtectedRoute><MembersPage /></ProtectedRoute>,
  },
  {
    path: "/recovery",
    element: <ProtectedRoute><RecoveryPage /></ProtectedRoute>,
  },
  {
    path: "/alerts",
    element: <ProtectedRoute><AlertsPage /></ProtectedRoute>,
  },
  {
    path: "/settings",
    element: <ProtectedRoute><SettingsPage /></ProtectedRoute>,
  },
  {
    path: "*",
    element: (
      <Suspense fallback={<PageLoader />}>
        <NotFound />
      </Suspense>
    ),
  },
], {
  future: {
    v7_startTransition: true,
    v7_relativeSplatPath: true,
  },
});

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <VaultProvider>
        <BlockchainProvider>
          <RouterProvider router={router} />
        </BlockchainProvider>
      </VaultProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
