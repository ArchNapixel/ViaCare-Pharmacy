import type { NavGroup, StaffRole } from "@/types/pharmacy";

export const ROLE_META: Record<
  StaffRole,
  { label: string; staffName: string; defaultRoute: string }
> = {
  admin: {
    label: "Admin / Owner",
    staffName: "Dr. Elena Santos",
    defaultRoute: "/",
  },
  pharmacist: {
    label: "Pharmacist",
    staffName: "Marco Villanueva, RPh",
    defaultRoute: "/expiry",
  },
  cashier: {
    label: "Cashier",
    staffName: "Camille Reyes",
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
        label: "POS Terminal",
        href: "/pos",
        icon: "pos",
        roles: ["admin", "pharmacist", "cashier"],
      },
      {
        label: "Shift & Drawer",
        href: "/pos/shift",
        icon: "shift",
        roles: ["admin", "pharmacist", "cashier"],
      },
      {
        label: "Sales & Receipts",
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
        label: "Product Catalog",
        href: "/inventory",
        icon: "inventory",
        roles: ["admin", "pharmacist"],
      },
      {
        label: "FEFO Expiry Monitor",
        href: "/expiry",
        icon: "expiry",
        roles: ["admin", "pharmacist"],
        badge: "7",
      },
      {
        label: "Stock Adjustments",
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
        label: "Reports & Exports",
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
        label: "Staff & Audit Log",
        href: "/users",
        icon: "users",
        roles: ["admin"],
      },
      {
        label: "Store Settings",
        href: "/settings",
        icon: "settings",
        roles: ["admin"],
      },
    ],
  },
];
