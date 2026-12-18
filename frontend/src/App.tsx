import { useEffect, lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import { useSettingsStore } from './store/settings.store';
import { useAuthStore } from './store/auth.store';
import MaintenancePage from './pages/public/MaintenancePage';

// Eagerly loaded shell & landing page for instant first paint
import PublicLayout from './components/layout/PublicLayout';
import LandingPage from './pages/public/LandingPage';
import ProtectedRoute from './components/auth/ProtectedRoute';
import ProfileCompletionGuard from './components/auth/ProfileCompletionGuard';
import ScrollToTop from './components/common/ScrollToTop';

// Lazy-loaded Layouts
const MemberLayout = lazy(() => import('./components/layout/MemberLayout'));
const AdminLayout = lazy(() => import('./components/layout/AdminLayout'));
const AdminLandingRedirect = lazy(() =>
  import('./components/layout/AdminLayout').then((m) => ({ default: m.AdminLandingRedirect }))
);
const SuperAdminLayout = lazy(() => import('./components/layout/SuperAdminLayout'));

// Lazy-loaded Public Pages
const CommunityPage = lazy(() => import('./pages/public/CommunityPage'));
const SuccessStoriesPage = lazy(() => import('./pages/public/SuccessStoriesPage'));
const MembershipPage = lazy(() => import('./pages/public/MembershipPage'));
const BlogListPage = lazy(() => import('./pages/public/BlogListPage'));
const BlogDetailPage = lazy(() => import('./pages/public/BlogDetailPage'));
const ContactPage = lazy(() => import('./pages/public/ContactPage'));
const AboutPage = lazy(() => import('./pages/public/AboutPage'));
const TermsPage = lazy(() => import('./pages/public/TermsPage'));
const PrivacyPage = lazy(() => import('./pages/public/PrivacyPage'));
const FaqPage = lazy(() => import('./pages/public/FaqPage'));
const SitemapPage = lazy(() => import('./pages/public/SitemapPage'));

// Lazy-loaded Auth Pages
const LoginPage = lazy(() => import('./pages/auth/LoginPage'));
const RegisterPage = lazy(() => import('./pages/auth/RegisterPage'));
const OtpVerifyPage = lazy(() => import('./pages/auth/OtpVerifyPage'));
const ForgotPasswordPage = lazy(() => import('./pages/auth/ForgotPasswordPage'));
const ResetPasswordPage = lazy(() => import('./pages/auth/ResetPasswordPage'));

// Lazy-loaded Member Pages
const DashboardPage = lazy(() => import('./pages/member/dashboard/DashboardPage'));
const ProfileViewPage = lazy(() => import('./pages/member/profile/ProfileViewPage'));
const ProfileEditPage = lazy(() => import('./pages/member/profile/ProfileEditPage'));
const ProfileCompletePage = lazy(() => import('./pages/member/profile/ProfileCompletePage'));
const BiodataEntryPage = lazy(() => import('./pages/member/profile/BiodataEntryPage'));
const SearchPage = lazy(() => import('./pages/member/search/SearchPage'));
const MatchesPage = lazy(() => import('./pages/member/search/MatchesPage'));
const HoroscopeMatchingPage = lazy(() => import('./pages/member/search/HoroscopeMatchingPage'));
const MessagesPage = lazy(() => import('./pages/member/messages/MessagesPage'));
const ChatPage = lazy(() => import('./pages/member/messages/ChatPage'));
const InterestsPage = lazy(() => import('./pages/member/messages/InterestsPage'));
const PremiumPage = lazy(() => import('./pages/member/premium/PremiumPage'));
const PaymentSuccessPage = lazy(() => import('./pages/member/premium/PaymentSuccessPage'));
const ProfileViewersPage = lazy(() => import('./pages/member/profile/ProfileViewersPage'));
const PaymentHistoryPage = lazy(() => import('./pages/member/payments/PaymentHistoryPage'));

// Lazy-loaded Admin Pages
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const AdminUsers = lazy(() => import('./pages/admin/AdminUsers'));
const AdminProfiles = lazy(() => import('./pages/admin/AdminProfiles'));
const AdminCommunities = lazy(() => import('./pages/admin/AdminCommunities'));
const AdminPlans = lazy(() => import('./pages/admin/AdminPlans'));
const AdminPayments = lazy(() => import('./pages/admin/AdminPayments'));
const AdminBlogs = lazy(() => import('./pages/admin/AdminBlogs'));
const AdminSuccessStories = lazy(() => import('./pages/admin/AdminSuccessStories'));
const AdminLogs = lazy(() => import('./pages/admin/AdminLogs'));
const AdminSettings = lazy(() => import('./pages/admin/AdminSettings'));
const AdminAiBiodata = lazy(() => import('./pages/admin/AdminAiBiodata'));
const AdminFaq = lazy(() => import('./pages/admin/AdminFaq'));
const AdminTestimonials = lazy(() => import('./pages/admin/AdminTestimonials'));
const AdminStaticPages = lazy(() => import('./pages/admin/AdminStaticPages'));
const AdminBiodataListPage = lazy(() => import('./pages/admin/AdminBiodataListPage'));
const BlankBiodataFormPrintPage = lazy(() => import('./pages/print/BlankBiodataFormPrintPage'));

// Lazy-loaded Super Admin Pages
const SuperAdminDashboard = lazy(() => import('./pages/super-admin/SuperAdminDashboard'));
const SuperAdminCommunities = lazy(() => import('./pages/super-admin/SuperAdminCommunities'));
const SuperAdminAdmins = lazy(() => import('./pages/super-admin/SuperAdminAdmins'));
const SuperAdminRevenue = lazy(() => import('./pages/super-admin/SuperAdminRevenue'));
const SuperAdminSettings = lazy(() => import('./pages/super-admin/SuperAdminSettings'));
const SuperAdminPlans = lazy(() => import('./pages/super-admin/SuperAdminPlans'));
const SuperAdminAuditLogs = lazy(() => import('./pages/super-admin/SuperAdminAuditLogs'));
const SuperAdminSystemSettings = lazy(() => import('./pages/super-admin/SuperAdminSystemSettings'));
const SuperAdminReports = lazy(() => import('./pages/super-admin/SuperAdminReports'));
const SuperAdminUsers = lazy(() => import('./pages/super-admin/SuperAdminUsers'));

// Lazy-loaded Error Pages
const NotFoundPage = lazy(() => import('./pages/public/NotFoundPage'));
const UnauthorizedPage = lazy(() => import('./pages/public/UnauthorizedPage'));

const PageLoader = () => (
  <div className="min-h-[60vh] flex items-center justify-center">
    <div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
  </div>
);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 5 * 60 * 1000,
      refetchOnWindowFocus: false,
    },
  },
});

const MaintenanceEnforcer = ({ children }: { children: React.ReactNode }) => {
  const maintenanceMode = useSettingsStore((s) => s.maintenanceMode);
  const { user, isAuthenticated, logout } = useAuthStore();
  const location = useLocation();

  const isAdminOrSuperAdmin =
    Boolean(isAuthenticated) &&
    (user?.role === 'ADMIN' ||
      user?.role === 'SUPER_ADMIN' ||
      (Array.isArray((user as any)?.roles) &&
        ((user as any).roles.includes('ADMIN') || (user as any).roles.includes('SUPER_ADMIN'))));

  // Invalidate ordinary member session immediately when maintenance is active
  useEffect(() => {
    if (maintenanceMode && isAuthenticated && !isAdminOrSuperAdmin) {
      logout();
    }
  }, [maintenanceMode, isAuthenticated, isAdminOrSuperAdmin, logout]);

  if (!maintenanceMode || isAdminOrSuperAdmin) {
    return (
      <>
        {maintenanceMode && isAdminOrSuperAdmin && (
          <div className="bg-amber-600 text-white text-xs font-semibold py-1.5 px-4 text-center sticky top-0 z-50 flex items-center justify-center gap-2 shadow-sm">
            <span>⚠️ Site Maintenance Mode is ACTIVE. Non-admin users currently see the maintenance page.</span>
            <a href="/super-admin/settings" className="underline font-bold hover:text-amber-100">
              Manage in Settings
            </a>
          </div>
        )}
        {children}
      </>
    );
  }

  // Paths allowed during maintenance for admins to log in or access admin panels
  const path = location.pathname.toLowerCase();
  const isAllowedPath =
    path === '/login' ||
    path === '/admin/login' ||
    path === '/verify-otp' ||
    path.startsWith('/admin') ||
    path.startsWith('/super-admin');

  if (isAllowedPath) {
    return <>{children}</>;
  }

  return <MaintenancePage />;
};

function App() {
  useEffect(() => {
    useSettingsStore.getState().fetchSettings();
    const { isAuthenticated, accessToken, fetchMe } = useAuthStore.getState();
    if (isAuthenticated || accessToken) {
      fetchMe().catch(() => null);
    }

    // Periodically recheck public settings / maintenance state every 20 seconds
    const interval = setInterval(() => {
      useSettingsStore.getState().fetchSettings().catch(() => null);
    }, 20000);

    return () => clearInterval(interval);
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <ScrollToTop />
        <MaintenanceEnforcer>
          <Suspense fallback={<PageLoader />}>
            <Routes>
          {/* ── Public & Auth Routes ── */}
          <Route element={<PublicLayout />}>
            <Route path="/" element={<LandingPage />} />
            <Route path="/community/:slug" element={<CommunityPage />} />
            <Route path="/success-stories" element={<SuccessStoriesPage />} />
            <Route path="/membership" element={<MembershipPage />} />
            <Route path="/blog" element={<BlogListPage />} />
            <Route path="/blog/:slug" element={<BlogDetailPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/terms" element={<TermsPage />} />
            <Route path="/terms-and-conditions" element={<TermsPage />} />
            <Route path="/privacy" element={<PrivacyPage />} />
            <Route path="/privacy-policy" element={<PrivacyPage />} />
            <Route path="/faq" element={<FaqPage />} />
            <Route path="/sitemap" element={<SitemapPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/maintenance" element={<MaintenancePage />} />
          </Route>

          {/* ── Standalone Public Biodata Form (No Website Header/Navbar) ── */}
          <Route path="/fill-biodata" element={<BiodataEntryPage />} />

          {/* ── Blank Biodata Form Print Page (No Layout – opens in new tab, auto-prints) ── */}
          <Route path="/print/blank-biodata" element={<BlankBiodataFormPrintPage />} />

          {/* ── Additional Auth Routes ── */}
          <Route path="/verify-otp" element={<OtpVerifyPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />

          {/* ── Member Routes (Protected) ── */}
          <Route element={<ProtectedRoute roles={['MEMBER', 'PREMIUM', 'ADMIN', 'SUPER_ADMIN']} />}>
            <Route element={<MemberLayout />}>
              {/* Profile completion wizard — accessible without profile guard */}
              <Route path="/complete-profile" element={<ProfileCompletePage />} />
              
              {/* Profile-gated routes */}
              <Route element={<ProfileCompletionGuard />}>
                <Route element={<ProtectedRoute permissions={['member:dashboard']} />}>
                  <Route path="/dashboard" element={<DashboardPage />} />
                </Route>
                <Route element={<ProtectedRoute permissions={['member:profile']} />}>
                  <Route path="/profile" element={<ProfileViewPage />} />
                  <Route path="/profile/:id" element={<ProfileViewPage />} />
                </Route>
                <Route element={<ProtectedRoute permissions={['member:search']} />}>
                  <Route path="/search" element={<SearchPage />} />
                  <Route path="/matches" element={<MatchesPage />} />
                  <Route path="/horoscope-matching" element={<HoroscopeMatchingPage />} />
                </Route>
                <Route element={<ProtectedRoute permissions={['member:messages']} />}>
                  <Route path="/messages" element={<MessagesPage />} />
                  <Route path="/messages/:chatId" element={<ChatPage />} />
                </Route>
                <Route element={<ProtectedRoute permissions={['member:interests']} />}>
                  <Route path="/interests" element={<InterestsPage />} />
                </Route>
                <Route element={<ProtectedRoute permissions={['member:viewers']} />}>
                  <Route path="/profile-viewers" element={<ProfileViewersPage />} />
                </Route>
                <Route path="/notifications" element={<DashboardPage />} />
                <Route path="/contact-history" element={<Navigate to="/dashboard" replace />} />
                <Route element={<ProtectedRoute permissions={['member:payments']} />}>
                  <Route path="/payment-history" element={<PaymentHistoryPage />} />
                </Route>
                <Route path="/settings" element={<ProfileEditPage />} />
              </Route>

              {/* Edit profile — accessible even if not 100% complete */}
              <Route element={<ProtectedRoute permissions={['member:profile']} />}>
                <Route path="/profile/edit" element={<ProfileEditPage />} />
                <Route path="/profile/biodata-form" element={<BiodataEntryPage />} />
              </Route>
              <Route element={<ProtectedRoute permissions={['member:upgrade']} />}>
                <Route path="/premium" element={<PremiumPage />} />
              </Route>
              <Route path="/payment/success" element={<PaymentSuccessPage />} />
            </Route>
          </Route>

          {/* ── Admin Routes (Protected) ── */}
          <Route element={<ProtectedRoute roles={['ADMIN', 'SUPER_ADMIN']} />}>
            <Route element={<AdminLayout />}>
              <Route path="/admin" element={<AdminLandingRedirect />} />
              <Route path="/admin/dashboard" element={<AdminDashboard />} />
              <Route path="/admin/users" element={<AdminUsers />} />
              <Route path="/admin/profiles" element={<AdminProfiles />} />
              <Route path="/admin/communities" element={<AdminCommunities />} />
              <Route path="/admin/plans" element={<AdminPlans />} />
              <Route path="/admin/payments" element={<AdminPayments />} />
              <Route path="/admin/blogs" element={<AdminBlogs />} />
              <Route path="/admin/success-stories" element={<AdminSuccessStories />} />
              <Route path="/admin/reports" element={<SuperAdminReports />} />
              <Route path="/admin/ai-biodata" element={<AdminAiBiodata />} />
              <Route path="/admin/biodata-entry" element={<BiodataEntryPage />} />
              <Route path="/admin/biodata-list" element={<AdminBiodataListPage />} />
              <Route path="/admin/logs" element={<AdminLogs />} />
              <Route path="/admin/settings" element={<AdminSettings />} />
              <Route path="/admin/faq" element={<AdminFaq />} />
              <Route path="/admin/testimonials" element={<AdminTestimonials />} />
              <Route path="/admin/static-pages" element={<AdminStaticPages />} />
            </Route>
          </Route>

          {/* ── Super Admin Routes (Protected strictly for SUPER_ADMIN) ── */}
          <Route element={<ProtectedRoute roles={['SUPER_ADMIN']} />}>
            <Route element={<SuperAdminLayout />}>
              <Route path="/super-admin" element={<Navigate to="/super-admin/dashboard" replace />} />
              <Route path="/super-admin/dashboard" element={<SuperAdminDashboard />} />
              <Route path="/super-admin/admins" element={<SuperAdminAdmins />} />
              <Route path="/super-admin/revenue" element={<SuperAdminRevenue />} />
              <Route path="/super-admin/communities" element={<SuperAdminCommunities />} />
              <Route path="/super-admin/users" element={<SuperAdminUsers />} />
              <Route path="/super-admin/profiles" element={<AdminProfiles />} />
              <Route path="/super-admin/plans" element={<SuperAdminPlans />} />
              <Route path="/super-admin/payments" element={<AdminPayments />} />
              <Route path="/super-admin/ai-biodata" element={<AdminAiBiodata />} />
              <Route path="/super-admin/biodata-entry" element={<BiodataEntryPage />} />
              <Route path="/super-admin/biodata-list" element={<AdminBiodataListPage />} />
              <Route path="/super-admin/blogs" element={<AdminBlogs />} />
              <Route path="/super-admin/success-stories" element={<AdminSuccessStories />} />
              <Route path="/super-admin/reports" element={<SuperAdminReports />} />
              <Route path="/super-admin/audit-logs" element={<SuperAdminAuditLogs />} />
              <Route path="/super-admin/system-settings" element={<SuperAdminSystemSettings />} />
              <Route path="/super-admin/settings" element={<SuperAdminSettings />} />
              <Route path="/super-admin/logs" element={<AdminLogs />} />
            </Route>
          </Route>

          {/* URL Aliases */}
          <Route path="/super admin/*" element={<Navigate to="/super-admin/dashboard" replace />} />
          <Route path="/super_admin/*" element={<Navigate to="/super-admin/dashboard" replace />} />

          {/* ── Error Routes ── */}
          <Route path="/unauthorized" element={<UnauthorizedPage />} />
          <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Suspense>
        </MaintenanceEnforcer>
      </BrowserRouter>

      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: {
            background: '#1A1330',
            color: '#fff',
            border: '1px solid rgba(255,255,255,0.1)',
            borderRadius: '12px',
          },
          success: { iconTheme: { primary: '#00D4AA', secondary: '#1A1330' } },
          error: { iconTheme: { primary: '#FF4D4D', secondary: '#1A1330' } },
        }}
      />
    </QueryClientProvider>
  );
}

export default App;
