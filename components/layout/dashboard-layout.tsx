"use client";

import { useState, useRef, useEffect, useMemo } from "react";
import {
  LayoutDashboard,
  TrendingUp,
  FileText,
  Settings,
  CreditCard,
  Users,
  BarChart3,
  Bell,
  LogOut,
  User,
  ChevronUp,
  X,
  Check,
  Trash2,
  Clock,
  User2,
  GraduationCap,
  ExternalLink,
  Database,
  Cake,
  FilePlus2,
  GitBranch,
} from "lucide-react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { formatDistanceToNow } from "date-fns";

import { useAuth, AppRole } from "@/lib/auth";
import { getSuperAdminPermissions } from "@/lib/super-admin-permissions";
import { useLogout } from "@/lib/logout";
import {
  getEmployeeToken,
  getEmployeeRoleLabel,
  clearEmployeeToken,
  type DecodedEmployee,
} from "@/lib/employee-auth";
import { useNotifications } from "@/hooks/use-notifications";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Card, CardHeader, CardContent, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { ThemeToggle } from "@/components/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { navigationPaths } from "@/lib/navigation";
import { ThemeLogo } from "@/components/theme-logo";
import { companiesApi, type Company } from "@/lib/companies-api";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { decodeJwt } from "@/lib/utils";

interface DashboardLayoutProps {
  children: React.ReactNode;
  userRole?:
  | "super_admin"
  | "aggregator"
  | "aggregator_member"
  | "lender"
  | "hrms_employee"
  | "lendgrid_sales";
}

const navigationConfig = {
  super_admin: [
    {
      title: "Overview",
      items: [
        {
          title: "Dashboard",
          url: navigationPaths.superAdmin.dashboard,
          icon: LayoutDashboard,
        },
      ],
    },
    {
      title: "Management",
      items: [
        {
          title: "Aggregator List",
          url: navigationPaths.superAdmin.aggregators,
          icon: User2,
        },
        {
          title: "Applications",
          url: navigationPaths.superAdmin.applications,
          icon: FileText,
        },
        {
          title: "Channel Manager",
          url: navigationPaths.superAdmin.salesUsers,
          icon: Users,
        },
        {
          title: "OMS Teams",
          url: navigationPaths.superAdmin.omsTeams,
          icon: Users,
        },
        {
          title: "Hierarchy Tree",
          url: navigationPaths.superAdmin.hierarchy,
          icon: GitBranch,
        },
        {
          title: "Deletion Requests",
          url: navigationPaths.superAdmin.deletionRequests,
          icon: Trash2,
        },
        {
          title: "Partner Wishes",
          url: navigationPaths.superAdmin.campaigns,
          icon: Bell,
        },
      ],
    },
    {
      title: "Financials",
      items: [
        {
          title: "Commission Rules",
          url: navigationPaths.superAdmin.commission,
          icon: CreditCard,
        },
        {
          title: "Commission Payouts",
          url: navigationPaths.superAdmin.payouts,
          icon: FileText,
        },
        {
          title: "Data Uploads",
          url: navigationPaths.superAdmin.dataUploads,
          icon: Database,
        },
      ],
    },
  ],
  aggregator: [
    {
      title: "Overview",
      items: [
        {
          title: "Dashboard",
          url: navigationPaths.aggregator.dashboard,
          icon: LayoutDashboard,
        },
      ],
    },
    {
      title: "Operations",
      items: [
        {
          title: "Applications",
          url: navigationPaths.aggregator.applications,
          icon: FileText,
        },
        {
          title: "Commission",
          url: navigationPaths.aggregator.commission,
          icon: TrendingUp,
        },
      ],
    },
    {
      title: "Organization",
      items: [
        { title: "Your Partners", url: navigationPaths.lendgridSales.partners, icon: Users },
        { title: "Team Management", url: navigationPaths.aggregator.team, icon: Users },
        {
          title: "Profile Settings",
          url: navigationPaths.aggregator.settings,
          icon: Settings,
        },
        {
          title: "Deletion Requests",
          url: navigationPaths.aggregator.deletionRequests,
          icon: Trash2,
        },
      ],
    },
    {
      title: "Resources",
      items: [
        {
          title: "Training Center",
          url: navigationPaths.aggregator.training,
          icon: GraduationCap,
        },
        {
          title: "SAAS Product",
          url: "https://f2fintech-lendgrid.vercel.app/",
          icon: CreditCard, // You can change this icon (e.g., CreditCard, LayoutDashboard, etc.)
          isExternal: true,
        },
      ],
    },
  ],
  aggregator_member: [
    {
      title: "Sales",
      items: [
        // { title: "Dashboard", url: navigationPaths.aggregatorMember.dashboard, icon: LayoutDashboard },
        {
          title: "Applications",
          url: navigationPaths.aggregatorMember.applications,
          icon: FileText,
        },
        {
          title: "Profile Settings",
          url: navigationPaths.aggregator.settings,
          icon: Settings,
        },
      ],
    },
  ],
  lender: [
    {
      title: "Overview",
      items: [
        {
          title: "Dashboard",
          url: navigationPaths.lender.dashboard,
          icon: LayoutDashboard,
        },
        {
          title: "Product Manager",
          url: navigationPaths.lender.products,
          icon: CreditCard,
        },
        {
          title: "Aggregator Insights",
          url: navigationPaths.lender.insights,
          icon: BarChart3,
        },
      ],
    },
    {
      title: "Operations",
      items: [
        {
          title: "Applications",
          url: navigationPaths.lender.applications,
          icon: CreditCard,
        },
        {
          title: "Payout Approval",
          url: navigationPaths.lender.payouts,
          icon: FileText,
        },
        {
          title: "Settings",
          url: navigationPaths.lender.settings,
          icon: Settings,
        },
      ],
    },
  ],
  hrms_employee: [
    {
      title: "Workspace",
      items: [
        {
          title: "Dashboard",
          url: navigationPaths.f2fintechEmployee.dashboard,
          icon: LayoutDashboard,
        },
        {
          title: "Profile",
          url: navigationPaths.f2fintechEmployee.profile,
          icon: User2,
        },
        {
          title: "Performance",
          url: navigationPaths.f2fintechEmployee.performance,
          icon: TrendingUp,
        },
      ],
    },
  ],
  lendgrid_sales: [
    {
      title: "Sales Workspace",
      items: [
        {
          title: "Applications",
          url: navigationPaths.lendgridSales.dashboard,
          icon: FileText,
        },
        {
          title: "Create Application",
          url: navigationPaths.lendgridSales.newApplication,
          icon: FilePlus2,
        },
        {
          title: "Your Partners",
          url: navigationPaths.lendgridSales.partners,
          icon: Users,
        },
        {
          title: "Customer Birthdays",
          url: navigationPaths.lendgridSales.birthdays,
          icon: Cake,
        },
      ],
    },
  ],
};

function AppSidebar({
  userRole,
  user,
}: {
  userRole:
  | "super_admin"
  | "aggregator"
  | "aggregator_member"
  | "lender"
  | "hrms_employee"
  | "lendgrid_sales";
  user?: any;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const logout = useLogout();
  const { setOpenMobile } = useSidebar();

  const rawNavigation = navigationConfig[userRole];
  const isOmsNonSales =
    (user?.source === "oms" || userRole === "lendgrid_sales") &&
    user?.isSales === false;

  const navigation = useMemo(() => {
    if (!rawNavigation || !Array.isArray(rawNavigation)) return rawNavigation;
    if (userRole === "lendgrid_sales" && isOmsNonSales) {
      const omsRoleLabel = user?.omsRole
        ? `${user.omsRole.charAt(0).toUpperCase() + user.omsRole.slice(1)} Workspace`
        : "Partners Workspace";
      return rawNavigation.map((group) => ({
        ...group,
        title: omsRoleLabel,
        items: group.items.filter(
          (item) =>
            item.url !== navigationPaths.lendgridSales.dashboard
        ),
      }));
    }
    return rawNavigation;
  }, [rawNavigation, userRole, isOmsNonSales, user?.omsRole]);

  const handleLogout = () => {
    if (userRole === "hrms_employee") {
      clearEmployeeToken();
      router.replace("/login");
    } else {
      logout();
    }
  };

  const getRoleDisplayName = (role: string) => {
    switch (role) {
      case "super_admin":
        return getSuperAdminPermissions(user?.email).roleLabel;
      case "aggregator":
        return "Aggregator Admin";
      case "aggregator_member":
        return "Aggregator Member";
      case "lender":
        return "Lender Admin";
      case "hrms_employee":
        return getEmployeeRoleLabel(user?.rawRole ?? "3");
      case "lendgrid_sales":
        return user?.omsRole && user.omsRole !== "sales"
          ? `OMS ${user.omsRole.charAt(0).toUpperCase() + user.omsRole.slice(1)}`
          : "Lendgrid Sales";
      default:
        return "User";
    }
  };

  const displayName = user?.username || user?.email || "User";
  const initials = (displayName || "U")
    .split(" ")
    .map((s: string) => s.charAt(0).toUpperCase())
    .slice(0, 2)
    .join("");

  if (!navigation || !Array.isArray(navigation)) {
    return (
      <Sidebar variant="inset" className="professional-sidebar">
        <SidebarHeader>
          <div className="p-4 text-sidebar-foreground">Loading...</div>
        </SidebarHeader>
      </Sidebar>
    );
  }

  return (
    <Sidebar variant="inset" className="professional-sidebar">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild>
              <Link
                href={navigationPaths.home}
                onClick={() => setOpenMobile(false)}
              >
                <div className="flex items-center gap-3">
                  <ThemeLogo
                    alt="F2Fintech Logo"
                    className="w-12 h-12 object-contain"
                  />

                  <span className="text-2xl font-bold tracking-wide text-primary">
                    LendGrid
                  </span>
                </div>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent className="px-3 py-2 space-y-4">
        {navigation.map((group) => (
          <SidebarGroup key={group.title}>
            <SidebarGroupLabel className="text-[10px] uppercase tracking-widest text-muted-foreground font-semibold px-4 pb-1">
              {group.title}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu className="space-y-1 mt-1">
                {/* === EXACT REFERENCE: THIS IS THE PIECE THAT WAS REPLACED === */}
                {group.items.map(
                  (item: {
                    url: string;
                    icon: React.ElementType;
                    title: string;
                    isExternal?: boolean;
                  }) => {
                    // Precise active matching
                    const isActive =
                      pathname === item.url ||
                      (item.url !== "/" && item.url !== navigationPaths.lendgridSales.dashboard && pathname.startsWith(item.url));
                    return (
                      <SidebarMenuItem key={item.title}>
                        <SidebarMenuButton
                          asChild
                          isActive={isActive}
                          className={`flex items-center gap-3 px-4 py-2.5 rounded-lg transition-all duration-200 ${isActive
                            ? "bg-primary/10 text-primary font-medium"
                            : "text-muted-foreground hover:bg-muted hover:text-foreground"
                            }`}
                        >
                          <Link
                            href={item.url}
                            onClick={() => setOpenMobile(false)}
                            target={item.isExternal ? "_blank" : undefined}
                            rel={
                              item.isExternal
                                ? "noopener noreferrer"
                                : undefined
                            }
                          >
                            <item.icon
                              className={`w-5 h-5 ${isActive ? "text-primary" : "text-muted-foreground"}`}
                            />

                            {/* Flex wrapper to space out the title text and the external icon */}
                            <span className="text-sm flex items-center gap-1.5 w-full justify-between">
                              {item.title}
                              {item.isExternal && (
                                <ExternalLink className="w-3.5 h-3.5 opacity-60 group-hover:opacity-100 transition-opacity" />
                              )}
                            </span>
                          </Link>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    );
                  },
                )}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton size="lg">
                  <Avatar className="h-8 w-8 rounded-lg ring-1 ring-border/50">
                    <AvatarImage
                      src={user?.profilePicture || ""}
                      alt={displayName}
                    />
                    <AvatarFallback className="rounded-lg bg-primary/15 text-primary font-bold text-xs">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                  <div className="grid flex-1 text-left text-sm leading-tight">
                    <span className="truncate font-semibold">
                      {displayName}
                    </span>
                    <span className="truncate text-xs text-muted-foreground">
                      {getRoleDisplayName(userRole)}
                    </span>
                  </div>
                  <ChevronUp className="ml-auto size-4" />
                </SidebarMenuButton>
              </DropdownMenuTrigger>

              <DropdownMenuContent
                className="w-[--radix-dropdown-menu-trigger-width] min-w-56 rounded-lg"
                side="bottom"
                align="end"
                sideOffset={4}
              >
                {/* My Profile — only visible for super admin */}
                {userRole === "super_admin" && (
                  <>
                    <DropdownMenuItem
                      onClick={() => router.push(navigationPaths.superAdmin.settings)}
                      className="cursor-pointer"
                    >
                      <User className="w-4 h-4 mr-2" />
                      My Profile
                    </DropdownMenuItem>
                    <Separator className="my-1" />
                  </>
                )}
                <DropdownMenuItem
                  onClick={handleLogout}
                  className="text-destructive focus:bg-destructive/15 focus:text-destructive cursor-pointer"
                >
                  <LogOut className="w-4 h-4 mr-2" />
                  Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}

export function DashboardLayout({ children, userRole }: DashboardLayoutProps) {
  const [showNotifications, setShowNotifications] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    (window as any).__lendgridNavbarAssistantMounted = true;
    window.dispatchEvent(new CustomEvent("lendgrid-navbar-mounted", { detail: true }));

    const onAssistantState = (e: Event) => {
      const detail = (e as CustomEvent<{ isOpen?: boolean }>).detail;
      setAssistantOpen(Boolean(detail?.isOpen));
    };
    window.addEventListener("lendgrid-assistant-state", onAssistantState);

    return () => {
      (window as any).__lendgridNavbarAssistantMounted = false;
      window.dispatchEvent(new CustomEvent("lendgrid-navbar-mounted", { detail: false }));
      window.removeEventListener("lendgrid-assistant-state", onAssistantState);
    };
  }, []);
  const router = useRouter();

  // Detect employee session first (employee_token cookie)
  const employeeToken = getEmployeeToken();
  const decodedEmployee: DecodedEmployee | null = employeeToken
    ? (decodeJwt(employeeToken) as DecodedEmployee)
    : null;
  const isEmployeeSession = decodedEmployee?.type === "hrms_employee";

  const { loading, role, user } = useAuth([
    "super_admin",
    "aggregator_admin",
    "aggregator_member",
    "lender_admin",
    "lendgrid_sales",
  ] as AppRole[]);
  const normalizedRole:
    | "super_admin"
    | "aggregator"
    | "aggregator_member"
    | "lender"
    | "hrms_employee"
    | "lendgrid_sales" = isEmployeeSession
      ? "hrms_employee"
      : role === "super_admin"
        ? "super_admin"
        : role === "aggregator_admin"
          ? "aggregator"
          : role === "aggregator_member"
            ? "aggregator_member"
            : role === "lendgrid_sales"
              ? "lendgrid_sales"
              : "lender";
  const employeeUser =
    isEmployeeSession && decodedEmployee
      ? {
        username:
          `${decodedEmployee.first_name} ${decodedEmployee.last_name}`.trim(),
        email: decodedEmployee.email,
        profilePicture: decodedEmployee.image,
        rawRole: decodedEmployee.role, // role_priority: '1'|'2'|'3'
      }
      : null;

  const isSalesRole = normalizedRole === "lendgrid_sales";
  const [companies, setCompanies] = useState<Company[]>([]);
  const [selectedCompanyId, setSelectedCompanyId] = useState<string>("");

  useEffect(() => {
    if (!isSalesRole) return;

    setSelectedCompanyId("101");
    localStorage.setItem("selectedCompanyId", "101");
    window.dispatchEvent(new CustomEvent("companyChanged", { detail: "101" }));

    companiesApi
      .getAll({ page: 1, limit: 100 })
      .then((res) => setCompanies(res.data?.results || []))
      .catch(console.error);
  }, [isSalesRole]);

  const handleCompanyChange = (value: string) => {
    setSelectedCompanyId(value);
    if (!value || value === "all") {
      localStorage.removeItem("selectedCompanyId");
    } else {
      localStorage.setItem("selectedCompanyId", value);
    }
    window.dispatchEvent(new CustomEvent("companyChanged", { detail: value }));
  };

  // Use notifications hook — subscription/fallback-poller handles freshness after initial load
  const {
    notifications,
    unreadCount,
    loading: notificationsLoading,
    markAsRead,
    markAllAsRead,
    deleteNotification,
  } = useNotifications({
    page: 1,
    limit: 10,
  });


  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        panelRef.current &&
        !panelRef.current.contains(event.target as Node)
      ) {
        setShowNotifications(false);
      }
    }
    if (showNotifications) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [showNotifications]);

  const handleNotificationClick = (notification: any) => {
    // Mark as read
    if (notification.status === "UNREAD") {
      markAsRead(notification._id);
    }

    // Navigate to action URL if exists
    if (notification.actionUrl) {
      router.push(notification.actionUrl);
      setShowNotifications(false);
    }
  };

  const handleDeleteNotification = (
    e: React.MouseEvent,
    notificationId: string,
  ) => {
    e.stopPropagation();
    deleteNotification(notificationId);
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "URGENT":
        return "text-red-500";
      case "HIGH":
        return "text-orange-500";
      case "MEDIUM":
        return "text-yellow-500";
      default:
        return "text-blue-500";
    }
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case "COMMISSION_STATUS_CHANGE":
        return <CreditCard className="h-4 w-4" />;
      case "TICKET_STATUS_CHANGE":
        return <FileText className="h-4 w-4" />;
      default:
        return <Bell className="h-4 w-4" />;
    }
  };

  if (loading) {
    return <div className="p-8 text-foreground">Loading...</div>;
  }

  return (
    <SidebarProvider>
      <AppSidebar
        userRole={userRole ?? normalizedRole}
        user={isEmployeeSession ? employeeUser : user}
      />

      <SidebarInset className="w-full min-w-0 max-w-full h-full bg-background !p-0 !m-0 overflow-x-hidden">
        <header className="professional-header flex h-16 items-center gap-2 px-4 sticky top-0 z-50">
          <SidebarTrigger className="-ml-1" />

          <div className="ml-auto flex items-center space-x-2 relative">
            {isSalesRole && user?.isSales !== false && (
              <Select
                value={selectedCompanyId}
                onValueChange={handleCompanyChange}
              >
                <SelectTrigger className="w-52 h-9 bg-background/50 border-border text-foreground text-sm">
                  <SelectValue placeholder="Select Aggregator..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Aggregators</SelectItem>
                  {companies.map((c) => (
                    <SelectItem key={c.id} value={String(c.companyId)}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}

            {/* Theme Toggle Button */}
            <ThemeToggle />

            {/* LendGrid AI Assistant Button (shown in navbar when logged in) */}
            {process.env.NEXT_PUBLIC_ASSISTANT_ENABLED !== "false" && (
              <Button
                id="navbar-assistant-trigger"
                type="button"
                variant="ghost"
                size="icon"
                className="relative rounded-full"
                onClick={() => {
                  setShowNotifications(false);
                  window.dispatchEvent(new CustomEvent("toggle-lendgrid-assistant"));
                }}
                aria-label={assistantOpen ? "Minimize LendGrid AI" : "Open LendGrid AI"}
                title="LendGrid AI"
              >
                <div className="relative w-7 h-7 rounded-full overflow-hidden flex items-center justify-center bg-gradient-to-br from-blue-fixed-light via-blue-fixed to-blue-fixed-hover border border-blue-fixed/30">
                  <img
                    src="/lendgrid-ai-logo.png"
                    srcSet="/lendgrid-ai-logo.png 1x, /lendgrid-ai-logo@2x.png 2x"
                    alt="LendGrid AI"
                    className="w-full h-full object-contain object-center scale-[1.06] select-none pointer-events-none"
                    draggable={false}
                  />
                </div>
                <span className="absolute bottom-1 right-1 w-2 h-2 bg-emerald-500 border border-background rounded-full" />
              </Button>
            )}

            {/* Notification Button */}
            <Button
              variant="ghost"
              size="icon"
              className="relative"
              onClick={() => setShowNotifications((p) => !p)}
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <Badge className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0 text-xs bg-destructive hover:bg-destructive notification-pulse">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </Badge>
              )}
            </Button>

            {showNotifications && (
              <div
                ref={panelRef}
                className="absolute right-0 top-14 w-[420px] z-50"
              >
                <Card className="glass-effect shadow-2xl rounded-2xl overflow-hidden">
                  <CardHeader className="border-b border-border py-4">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg flex items-center gap-2">
                        <div className="p-2 bg-primary/20 rounded-lg">
                          <Bell className="h-5 w-5 text-primary" />
                        </div>
                        <span className="text-foreground">Notifications</span>
                        {unreadCount > 0 && (
                          <Badge className="bg-destructive hover:bg-destructive px-2 py-0.5 text-xs">
                            {unreadCount} new
                          </Badge>
                        )}
                      </CardTitle>
                      <div className="flex items-center gap-1">
                        {unreadCount > 0 && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={markAllAsRead}
                            className="text-xs h-8 px-3"
                          >
                            <Check className="h-3 w-3 mr-1" />
                            Mark all
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setShowNotifications(false)}
                          className="h-8 w-8"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardHeader>

                  <ScrollArea className="h-[450px]">
                    {notificationsLoading ? (
                      <div className="flex items-center justify-center h-[450px]">
                        <div className="flex flex-col items-center gap-3">
                          <div className="professional-spinner h-10 w-10" />
                          <p className="text-sm text-muted-foreground">
                            Loading notifications...
                          </p>
                        </div>
                      </div>
                    ) : notifications.length === 0 ? (
                      <div className="flex flex-col items-center justify-center h-[450px] px-6">
                        <div className="p-4 bg-muted rounded-full mb-4">
                          <Bell className="h-12 w-12 text-muted-foreground" />
                        </div>
                        <p className="text-base font-medium mb-1">
                          No notifications yet
                        </p>
                        <p className="text-sm text-muted-foreground text-center">
                          We'll notify you when something important happens
                        </p>
                      </div>
                    ) : (
                      <CardContent className="p-0">
                        {notifications.map((notification, index) => {
                          const isUnread = notification.status === "UNREAD";
                          const isHighPriority =
                            notification.priority === "HIGH" ||
                            notification.priority === "URGENT";
                          const priorityColor =
                            notification.priority === "URGENT"
                              ? "text-red-400"
                              : notification.priority === "HIGH"
                                ? "text-orange-400"
                                : "text-blue-400";

                          return (
                            <div key={notification._id}>
                              <div
                                className={`relative p-4 hover:bg-muted/50 cursor-pointer transition-all group ${isUnread ? "bg-primary/10 border-l-4 border-primary" : "bg-transparent border-l-4 border-transparent"}`}
                                onClick={() =>
                                  handleNotificationClick(notification)
                                }
                              >
                                {isUnread && isHighPriority && (
                                  <div className="absolute top-2 right-2">
                                    <div
                                      className={`w-2 h-2 rounded-full ${notification.priority === "URGENT" ? "bg-destructive animate-pulse" : "bg-orange-500"}`}
                                      title={notification.priority}
                                    />
                                  </div>
                                )}

                                <div className="flex items-start gap-3">
                                  {/* Content */}
                                  <div className="flex-1 space-y-1.5 min-w-0 pr-6">
                                    <div className="flex items-start justify-between gap-2">
                                      <p
                                        className={`text-sm font-semibold ${isUnread ? "text-foreground" : "text-muted-foreground"}`}
                                      >
                                        {notification.title}
                                      </p>
                                      {isUnread && (
                                        <div className="h-2 w-2 rounded-full bg-primary flex-shrink-0 mt-1.5 shadow-lg shadow-primary/50" />
                                      )}
                                    </div>
                                    <p
                                      className={`text-xs leading-relaxed ${isUnread ? "text-muted-foreground" : "text-muted-foreground/70"}`}
                                    >
                                      {notification.message}
                                    </p>
                                    <div className="flex items-center justify-between pt-1">
                                      <p className="text-xs flex items-center gap-1 text-muted-foreground">
                                        <Clock className="h-3 w-3" />
                                        {formatDistanceToNow(
                                          new Date(notification.createdAt),
                                          {
                                            addSuffix: true,
                                          },
                                        )}
                                      </p>
                                      <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity hover:text-destructive"
                                        onClick={(e) =>
                                          handleDeleteNotification(
                                            e,
                                            notification._id,
                                          )
                                        }
                                      >
                                        <Trash2 className="h-3.5 w-3.5" />
                                      </Button>
                                    </div>
                                  </div>
                                </div>
                              </div>
                              {index < notifications.length - 1 && (
                                <Separator />
                              )}
                            </div>
                          );
                        })}
                      </CardContent>
                    )}
                  </ScrollArea>

                  {/* Footer: "View all" links to the full paginated notifications page */}
                  {notifications.length > 0 && (
                    <div className="border-t border-border p-3">
                      <Button
                        variant="ghost"
                        className="w-full text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg h-9 flex items-center justify-center gap-1.5"
                        onClick={() => {
                          setShowNotifications(false);
                          const notifPath =
                            normalizedRole === "super_admin"
                              ? "/super-admin/notification"
                              : normalizedRole === "aggregator"
                                ? "/aggregator/notification"
                                : normalizedRole === "lender"
                                  ? "/lender/notification"
                                  : "/notification";
                          router.push(notifPath);
                        }}
                      >
                        View all notifications
                        <ExternalLink className="h-3.5 w-3.5 opacity-60" />
                      </Button>
                    </div>
                  )}
                </Card>
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 w-full min-w-0 max-w-full min-h-screen bg-background !p-4 overflow-x-hidden">
          {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
