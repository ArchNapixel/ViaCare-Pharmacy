import type { NavGroup, StaffRole } from "@/types/pharmacy";

export const ROLE_META: Record<
  StaffRole,
  { label: string; defaultRoute: string }
> = {
  admin: {
    label: "Admin / Owner",
    defaultRoute: "/",
  },
  pharmacist: {
    label: "Pharmacist",
    defaultRoute: "/expiry",
  },
  cashier: {
    label: "Cashier",
    defaultRoute: "/pos",
  },
};

export const NAV_GROUPS: NavGroup[] = [
  {
    title: "Operations",
    items: [
      {
        label: "Dashboard",
        href: "/",
        icon: "dashboard",
        roles: ["admin", "pharmacist", "cashier"],
      },
      {
        label: "POS",
        href: "/pos",
        icon: "pos",
        roles: ["admin", "pharmacist", "cashier"],
      },
      {
        label: "Shift",
        href: "/pos/shift",
        icon: "shift",
        roles: ["admin", "pharmacist", "cashier"],
      },
      {
        label: "Sales",
        href: "/sales",
        icon: "sales",
        roles: ["admin", "pharmacist", "cashier"],
      },
    ],
  },
  {
    title: "Inventory",
    items: [
      {
        label: "Inventory",
        href: "/inventory",
        icon: "inventory",
        roles: ["admin", "pharmacist"],
      },
      {
        label: "Expiry",
        href: "/expiry",
        icon: "expiry",
        roles: ["admin", "pharmacist"],
      },
      {
        label: "Adjustments",
        href: "/inventory/adjustments",
        icon: "adjustments",
        roles: ["admin", "pharmacist"],
      },
    ],
  },
  {
    title: "Insights",
    items: [
      {
        label: "Reports",
        href: "/reports",
        icon: "reports",
        roles: ["admin", "pharmacist"],
      },
    ],
  },
  {
    title: "Administration",
    items: [
      {
        label: "Staff & Audit",
        href: "/users",
        icon: "users",
        roles: ["admin"],
      },
      {
        label: "Settings",
        href: "/settings",
        icon: "settings",
        roles: ["admin"],
      },
    ],
  },
];
