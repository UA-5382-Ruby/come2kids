import {
  Bell,
  Building,
  Calendar,
  FileDiff,
  Flag,
  LayoutDashboard,
  MessageCircleQuestionMark,
  ScrollText,
  Settings,
  ShoppingBag,
  Star,
  Ticket,
  User,
  Users,
} from 'lucide-react'
import type { SidebarItem } from './sidebar-item'

export const accountSidebarItems: SidebarItem[] = [
  { key: 'profile', href: '/account/profile', icon: User },
  { key: 'orders', href: '/account/orders', icon: ShoppingBag },
  { key: 'tickets', href: '/account/tickets', icon: Ticket },
  { key: 'subscriptions', href: '/account/subscriptions', icon: Bell },
]

export const organizationSidebarItems: SidebarItem[] = [
  { key: 'dashboard', href: '/org', icon: LayoutDashboard, end: true },
  { key: 'events', href: '/org/events', icon: Calendar },
  { key: 'managers', href: '/org/managers', icon: Users },
  { key: 'questions', href: '/org/questions', icon: MessageCircleQuestionMark },
  { key: 'reviews', href: '/org/reviews', icon: Star },
  { key: 'settings', href: '/org/settings', icon: Settings },
]

export const moderationSidebarItems: SidebarItem[] = [
  { key: 'organizations', href: '/moderation/organizations', icon: Building },
  { key: 'events', href: '/moderation/events', icon: Calendar },
  { key: 'revisions', href: '/moderation/revisions', icon: FileDiff },
  { key: 'appeals', href: '/moderation/appeals', icon: Flag },
  { key: 'questions', href: '/moderation/questions', icon: MessageCircleQuestionMark },
  { key: 'logs', href: '/moderation/logs', icon: ScrollText },
]
