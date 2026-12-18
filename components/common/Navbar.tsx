"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronDown, LayoutDashboard, LogOut } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { navigationPaths } from "@/lib/navigation";
import { ThemeLogo } from "@/components/theme-logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { decodeJwt } from "@/lib/utils";
import { useLogout } from "@/lib/logout";
import {
  clearEmployeeToken,
  getEmployeeRoleLabel,
  getEmployeeToken,
  type DecodedEmployee,
} from "@/lib/employee-auth";

interface NavbarSession {
  displayName: string;
  roleLabel: string;
  dashboardPath: string;
  initials: string;
  isEmployee: boolean;
}

function readCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie
    .split("; ")
    .find((row) => row.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.split("=")[1] || "") || null : null;
}

function getClientSession(): NavbarSession | null {
  const lendgridToken = readCookie("lendgrid_cookie");
  if (lendgridToken) {
    const decoded = decodeJwt(lendgridToken) as Record<string, any> | null;
    if (decoded && (!decoded.exp || decoded.exp * 1000 > Date.now())) {
      const rawRole = String(decoded.role || "").toLowerCase();
      const isOms =
        decoded.source === "oms" ||
        rawRole === "sales" ||
        rawRole === "sub_admin" ||
        rawRole === "lendgrid_sales";

      const displayName =
        decoded.username ||
        decoded.name ||
        (decoded.first_name
          ? `${decoded.first_name} ${decoded.last_name || ""}`.trim()
          : "") ||
        decoded.email ||
        "User";

      let roleLabel = "User";
      let dashboardPath = navigationPaths.home;

      if (isOms) {
        roleLabel =
          rawRole && rawRole !== "sales"
            ? `OMS ${rawRole.charAt(0).toUpperCase() + rawRole.slice(1)}`
            : "Lendgrid Sales";
        dashboardPath =
          rawRole === "sales"
            ? navigationPaths.lendgridSales.dashboard
            : navigationPaths.lendgridSales.partners;
      } else if (rawRole === "super_admin") {
        roleLabel = "Super Admin";
        dashboardPath = navigationPaths.superAdmin.dashboard;
      } else if (rawRole === "aggregator_admin") {
        roleLabel = "Aggregator Admin";
        dashboardPath = navigationPaths.aggregator.dashboard;
      } else if (rawRole === "aggregator_member") {
        roleLabel = "Aggregator Member";
        dashboardPath = navigationPaths.aggregatorMember.applications;
      } else if (rawRole === "lender_admin") {
        roleLabel = "Lender Admin";
        dashboardPath = navigationPaths.lender.dashboard;
      }

      return {
        displayName,
        roleLabel,
        dashboardPath,
        initials: displayName.charAt(0).toUpperCase() || "U",
        isEmployee: false,
      };
    }
  }

  const employeeToken = getEmployeeToken();
  if (employeeToken) {
    const decoded = decodeJwt(employeeToken) as DecodedEmployee | null;
    if (decoded && (!decoded.exp || decoded.exp * 1000 > Date.now())) {
      const displayName =
        `${decoded.first_name || ""} ${decoded.last_name || ""}`.trim() ||
        decoded.email ||
        "Employee";
      return {
        displayName,
        roleLabel: getEmployeeRoleLabel(decoded.role ?? "3"),
        dashboardPath: navigationPaths.f2fintechEmployee.dashboard,
        initials: displayName.charAt(0).toUpperCase() || "E",
        isEmployee: true,
      };
    }
  }

  return null;
}

export default function Navbar() {
  const router = useRouter();
  const logout = useLogout();
  const [session, setSession] = useState<NavbarSession | null>(null);

  useEffect(() => {
    setSession(getClientSession());
  }, []);

  const handleLogout = () => {
    if (session?.isEmployee) {
      clearEmployeeToken();
      setSession(null);
      router.replace(navigationPaths.login);
    } else {
      setSession(null);
      logout();
    }
  };

  return (
    <div className="fixed top-2 md:top-5 inset-x-0 z-50 mx-auto w-[98%] md:w-[95%] max-w-7xl">
      <nav
        className="flex items-center justify-between rounded-2xl px-2 sm:px-4 md:px-6 py-1 shadow-[0_8px_30px_rgba(0,0,0,0.12)] dark:shadow-[0_8px_40px_rgba(0,0,0,0.8)] ring-1 ring-black/5 dark:ring-white/10 backdrop-blur-xl"
        style={{ backgroundColor: 'hsl(var(--navbar-bg) / 0.9)' }}
      >
        <div
          className="flex items-center gap-1 md:gap-2 cursor-pointer"
          onClick={() => router.push('/')}
        >
          <ThemeLogo
            alt="F2Fintech Logo"
            className="w-8 h-8 md:w-16 md:h-16 shrink-0"
          />
          <span className="text-lg md:text-2xl font-bold tracking-wide cursor-pointer" style={{ color: '#3b82f6' }}>
            LendGrid
          </span>
        </div>

        <div className="hidden md:flex items-center gap-8">
          {["Features", "Solution", "Testimonials", "Contact"].map((item) => (
            <Link
              key={item}
              href={`#${item.toLowerCase()}`}
              className="text-lg font-semibold text-foreground/90 hover:text-primary transition-colors"
            >
              {item}
            </Link>
          ))}
        </div>

        <div className="flex items-center gap-1.5 md:gap-3">
          <ThemeToggle />
          {session ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  className="flex items-center gap-2.5 rounded-2xl px-2.5 py-1.5 h-auto hover:bg-muted/60"
                >
                  <Avatar className="h-8 w-8 rounded-lg ring-1 ring-border/50">
                    <AvatarFallback className="rounded-lg bg-primary/15 text-primary font-bold text-xs">
                      {session.initials}
                    </AvatarFallback>
                  </Avatar>
                  <div className="hidden sm:grid text-left text-sm leading-tight max-w-[140px]">
                    <span className="truncate font-semibold text-foreground">
                      {session.displayName}
                    </span>
                    <span className="truncate text-xs text-muted-foreground">
                      {session.roleLabel}
                    </span>
                  </div>
                  <ChevronDown className="h-4 w-4 text-muted-foreground" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48 rounded-lg">
                <DropdownMenuItem
                  onClick={() => router.push(session.dashboardPath)}
                  className="cursor-pointer"
                >
                  <LayoutDashboard className="w-4 h-4 mr-2" />
                  Dashboard
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={handleLogout}
                  className="text-destructive focus:text-destructive cursor-pointer"
                >
                  <LogOut className="w-4 h-4 mr-2" />
                  Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <>
              <Link href={navigationPaths.login}>
                <Button
                  variant="outline"
                  className="rounded-2xl px-3 md:px-4 py-1.5 md:py-2 flex items-center justify-center font-semibold text-xs md:text-base border-2 hover:bg-blue-fixed/10 transition-all h-auto"
                  style={{ borderColor: '#3b82f6', color: '#3b82f6' }}
                >
                  Login
                </Button>
              </Link>
              <Link href={navigationPaths.signup}>
                <Button
                  className="rounded-2xl px-3 md:px-4 py-1.5 md:py-2 flex items-center justify-center font-bold text-xs md:text-base text-white hover:opacity-90 shadow-md transition-all h-auto"
                  style={{ backgroundColor: '#3b82f6' }}
                >
                  Sign Up
                </Button>
              </Link>
            </>
          )}
        </div>
      </nav>
    </div>
  );
}
