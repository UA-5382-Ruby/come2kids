import { Navigate, Route, Routes } from 'react-router-dom'
import { MainLayout } from '@/layouts/main-layout'
import { OrgCabinetLayout } from '@/layouts/org-cabinet-layout'
import {
  BlockedPage,
  CheckEmailPage,
  ConfirmEmailPage,
  CreateOrganizationPage,
  EventDetailsPage,
  EventsCatalogPage,
  ForgotPasswordPage,
  LoginPage,
  ModerationAppealsPage,
  ModerationEventsPage,
  ModerationLogsPage,
  ModerationOrganizationsPage,
  ModerationQuestionsPage,
  ModerationRevisionsPage,
  NotFoundPage,
  OrderDetailsPage,
  OrdersPage,
  OrganizationDetailsPage,
  OrganizationsPage,
  OrgDashboardPage,
  OrgEventCheckInPage,
  OrgEventEditorPage,
  OrgEventParticipantsPage,
  OrgEventsPage,
  OrgManagersPage,
  OrgQuestionsPage,
  OrgReviewsPage,
  OrgSettingsPage,
  ProfilePage,
  QuestionsPage,
  RegisterPage,
  ResetPasswordPage,
  SubscriptionsPage,
  TicketsPage,
  UnsubscribePage,
} from '@/pages'

import { ModerationLayout } from '@/pages/moderation/moderation-layout'
import { RequireOrganization } from '@/pages/org/require-organization'
import { GuestRoute, ModeratorRoute, OrgRoute, ProtectedRoute } from '@/routes'

import type { AuthUser } from '@/types/auth'

interface AppRouterProps {
  user: AuthUser | null
}

export function AppRouter({ user }: AppRouterProps) {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route path="/" element={<EventsCatalogPage />} />
        <Route path="/events" element={<EventsCatalogPage />} />
        <Route path="/events/:id" element={<EventDetailsPage />} />
        <Route path="/organizations" element={<OrganizationsPage />} />
        <Route path="/organizations/:slug" element={<OrganizationDetailsPage />} />
        <Route path="/questions" element={<QuestionsPage />} />
        <Route path="/confirm-email" element={<ConfirmEmailPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/unsubscribe" element={<UnsubscribePage />} />
        <Route path="/blocked" element={<BlockedPage />} />

        <Route element={<GuestRoute user={user} />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/register/check-email" element={<CheckEmailPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        </Route>

        <Route element={<ProtectedRoute user={user} />}>
          <Route path="/account" element={<Navigate to="/account/profile" replace />} />
          <Route path="/account/orders" element={<OrdersPage />} />
          <Route path="/account/orders/:id" element={<OrderDetailsPage />} />
          <Route path="/account/tickets" element={<TicketsPage />} />
          <Route path="/account/subscriptions" element={<SubscriptionsPage />} />
          <Route path="/account/profile" element={<ProfilePage />} />
        </Route>

        {/* One layout instance for the whole cabinet, so moving between pages keeps the sidebar. */}
        <Route element={<ProtectedRoute user={user} />}>
          <Route element={<OrgCabinetLayout />}>
            {/* Open to every signed-in user: someone without an organization gets an offer to create one. */}
            <Route path="/org" element={<OrgDashboardPage />} />
            <Route path="/org/new" element={<CreateOrganizationPage />} />

            <Route element={<OrgRoute user={user} />}>
              <Route path="/org/settings" element={<OrgSettingsPage />} />
              <Route path="/org/events" element={<OrgEventsPage />} />
              <Route path="/org/events/new" element={<OrgEventEditorPage />} />
              <Route path="/org/events/:id/edit" element={<OrgEventEditorPage />} />
              <Route path="/org/events/:id/participants" element={<OrgEventParticipantsPage />} />
              <Route path="/org/events/:id/check-in" element={<OrgEventCheckInPage />} />
              <Route path="/org/managers" element={<OrgManagersPage />} />
              {/* These pages need an active organization to load their data. */}
              <Route element={<RequireOrganization />}>
                <Route path="/org/questions" element={<OrgQuestionsPage />} />
                <Route path="/org/reviews" element={<OrgReviewsPage />} />
              </Route>
            </Route>
          </Route>
        </Route>

        <Route element={<ModeratorRoute user={user} />}>
          <Route path="/moderation" element={<Navigate to="/moderation/organizations" replace />} />
          <Route element={<ModerationLayout />}>
            <Route path="/moderation/organizations" element={<ModerationOrganizationsPage />} />
            <Route path="/moderation/events" element={<ModerationEventsPage />} />
            <Route path="/moderation/revisions" element={<ModerationRevisionsPage />} />
            <Route path="/moderation/appeals" element={<ModerationAppealsPage />} />
            <Route path="/moderation/questions" element={<ModerationQuestionsPage />} />
            <Route path="/moderation/logs" element={<ModerationLogsPage />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
