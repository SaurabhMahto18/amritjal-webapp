
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Bell,
  Boxes,
  CheckCircle2,
  ChevronDown,
  CircleDollarSign,
  ClipboardList,
  Droplets,
  LayoutDashboard,
  Menu,
  Package,
  Plus,
  Search,
  Settings,
  TrendingUp,
  Truck,
  Users,
  Wallet,
  X,
} from "lucide-react";

import LandingNavbar from "../../../../components/landing/LandingNavbar";
import LandingFooter from "../../../../components/landing/LandingFooter";

const dashboardTabs = ["Overview", "Deliveries", "Payments"];

const chartValues = [34, 48, 39, 64, 52, 75, 59, 83, 68, 91, 76, 100];

const activities = [
  {
    name: "Rahul Kumar",
    detail: "Delivery recorded",
    time: "10 min ago",
    amount: "+2 jars",
    color: "bg-cyan-100 text-cyan-700",
    icon: Truck,
  },
  {
    name: "Priya Sharma",
    detail: "Payment received",
    time: "25 min ago",
    amount: "₹500",
    color: "bg-emerald-100 text-emerald-700",
    icon: Wallet,
  },
  {
    name: "Amit Verma",
    detail: "New customer added",
    time: "1 hour ago",
    amount: "New",
    color: "bg-violet-100 text-violet-700",
    icon: Users,
  },
];

const overviewStats = [
  {
    label: "Total Customers",
    value: "248",
    change: "+12 this month",
    icon: Users,
    color: "bg-blue-50 text-blue-700",
  },
  {
    label: "Today's Deliveries",
    value: "186",
    change: "Delivery activity",
    icon: Truck,
    color: "bg-cyan-50 text-cyan-700",
  },
  {
    label: "Monthly Collection",
    value: "₹48,250",
    change: "Payment records",
    icon: Wallet,
    color: "bg-emerald-50 text-emerald-700",
  },
  {
    label: "Jar Inventory",
    value: "520",
    change: "Illustrative quantity",
    icon: Package,
    color: "bg-violet-50 text-violet-700",
  },
];

const features = [
  {
    number: "01",
    title: "Business at a Glance",
    description:
      "Get a consolidated view of customer records, deliveries, payments and inventory from your dashboard.",
    icon: LayoutDashboard,
  },
  {
    number: "02",
    title: "Delivery Visibility",
    description:
      "Review delivery activity and keep track of your daily water jar distribution records.",
    icon: Truck,
  },
  {
    number: "03",
    title: "Payment Overview",
    description:
      "Keep payment records organized and review customer balances and collections.",
    icon: CircleDollarSign,
  },
  {
    number: "04",
    title: "Inventory Tracking",
    description:
      "Monitor jar-related records and understand the movement of jars in your business.",
    icon: Boxes,
  },
];

const faqs = [
  {
    question: "Is this a live dashboard?",
    answer:
      "This page displays an illustrative dashboard preview to demonstrate the interface and types of business information Amrit Jal helps organize. The displayed figures are sample values, not live account data.",
  },
  {
    question: "What information can I manage from the dashboard?",
    answer:
      "Amrit Jal is designed to help manage customer records, delivery activities, jar inventory, payments, invoices, expenses and business performance.",
  },
  {
    question: "Can I manage daily deliveries?",
    answer:
      "Yes. Amrit Jal provides delivery management functionality to help you maintain and review daily delivery records.",
  },
  {
    question: "Can I track payments and outstanding balances?",
    answer:
      "You can maintain payment records and monitor customer balances through the available payment management functionality.",
  },
];

function MiniChart() {
  return (
    <div className="relative mt-5 h-40 w-full">
      <div className="absolute inset-0 flex flex-col justify-between">
        {[0, 1, 2, 3].map((item) => (
          <div
            key={item}
            className="border-t border-dashed border-slate-200"
          />
        ))}
      </div>

      <div className="absolute inset-0 flex items-end justify-between gap-2 px-1">
        {chartValues.map((height, index) => (
          <div
            key={index}
            className="group relative flex h-full flex-1 items-end"
          >
            <div
              className="chart-bar w-full rounded-t-md bg-gradient-to-t from-teal-600 to-cyan-400 opacity-80 transition duration-300 group-hover:opacity-100"
              style={{
                height: `${height}%`,
                animationDelay: `${index * 65}ms`,
              }}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

function DashboardMockup() {
  const [activeTab, setActiveTab] = useState("Overview");

  return (
    <div className="dashboard-float relative mx-auto w-full max-w-3xl">
      <div className="absolute -inset-6 rounded-[2.5rem] bg-gradient-to-r from-cyan-400/20 via-teal-300/10 to-blue-500/20 blur-3xl" />

      <div className="relative overflow-hidden rounded-2xl border border-white/15 bg-white shadow-2xl shadow-black/30 sm:rounded-3xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#087E80] text-white">
              <Droplets size={18} />
            </div>
            <span className="font-bold tracking-tight text-[#071B2D]">
              Amrit Jal
            </span>
            <span className="hidden rounded-md bg-slate-100 px-2 py-1 text-[10px] font-semibold text-slate-500 sm:inline">
              BUSINESS PANEL
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Search preview"
              className="hidden rounded-lg bg-slate-50 p-2 text-slate-500 sm:block"
            >
              <Search size={16} />
            </button>
            <button
              type="button"
              aria-label="Notifications preview"
              className="relative rounded-lg bg-slate-50 p-2 text-slate-500"
            >
              <Bell size={16} />
              <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-rose-500" />
            </button>
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#DDF7F4] text-xs font-bold text-[#087E80]">
              AJ
            </div>
          </div>
        </div>

        <div className="grid min-h-[440px] grid-cols-[54px_1fr] sm:grid-cols-[175px_1fr]">
          {/* Sidebar */}
          <aside className="border-r border-slate-100 bg-[#FAFCFD] px-2 py-5 sm:px-3">
            <p className="hidden px-3 text-[10px] font-bold uppercase tracking-widest text-slate-400 sm:block">
              Workspace
            </p>

            <div className="mt-4 space-y-1">
              {[
                { label: "Overview", icon: LayoutDashboard },
                { label: "Customers", icon: Users },
                { label: "Deliveries", icon: Truck },
                { label: "Inventory", icon: Package },
                { label: "Payments", icon: Wallet },
                { label: "Reports", icon: BarChart3 },
              ].map((item, index) => {
                const Icon = item.icon;
                const selected =
                  activeTab === item.label ||
                  (activeTab === "Overview" && index === 0);

                return (
                  <div
                    key={item.label}
                    className={`flex items-center justify-center gap-3 rounded-lg px-2 py-3 text-xs font-medium sm:justify-start sm:px-3 ${
                      selected
                        ? "bg-[#E6F7F5] text-[#087E80]"
                        : "text-slate-500"
                    }`}
                  >
                    <Icon size={17} />
                    <span className="hidden sm:inline">
                      {item.label}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="mt-10 hidden rounded-xl bg-[#071B2D] p-3 text-white sm:block">
              <p className="text-xs font-semibold">Need assistance?</p>
              <p className="mt-1 text-[10px] leading-5 text-slate-300">
                Manage your business with ease.
              </p>
            </div>
          </aside>

          {/* Main dashboard */}
          <div className="min-w-0 bg-[#F7FAFC] p-3 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[10px] text-slate-400 sm:text-xs">
                  Dashboard / Business
                </p>
                <h2 className="mt-1 text-base font-bold text-[#071B2D] sm:text-xl">
                  Business Overview
                </h2>
              </div>

              <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[10px] text-slate-500 sm:px-3 sm:text-xs">
                This month
                <ChevronDown size={13} />
              </div>
            </div>

            <div className="mt-4 flex gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-white p-1">
              {dashboardTabs.map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveTab(tab)}
                  className={`shrink-0 rounded-lg px-3 py-2 text-[10px] font-semibold transition sm:px-4 sm:text-xs ${
                    activeTab === tab
                      ? "bg-[#087E80] text-white shadow-sm"
                      : "text-slate-500 hover:bg-slate-50"
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            {activeTab === "Overview" && (
              <>
                <div className="mt-4 grid grid-cols-2 gap-2 sm:gap-3">
                  {overviewStats.map((stat) => {
                    const Icon = stat.icon;

                    return (
                      <div
                        key={stat.label}
                        className="rounded-xl border border-slate-100 bg-white p-3 sm:p-4"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[9px] leading-4 text-slate-500 sm:text-xs">
                            {stat.label}
                          </span>
                          <span className={`rounded-lg p-1.5 ${stat.color}`}>
                            <Icon size={13} />
                          </span>
                        </div>
                        <p className="mt-2 text-base font-bold text-[#071B2D] sm:text-xl">
                          {stat.value}
                        </p>
                        <p className="mt-1 text-[9px] text-slate-400">
                          {stat.change}
                        </p>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-3 grid gap-3 lg:grid-cols-[1.4fr_1fr]">
                  <div className="rounded-xl border border-slate-100 bg-white p-3 sm:p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-xs font-bold text-[#071B2D]">
                          Business Activity
                        </p>
                        <p className="mt-1 text-[9px] text-slate-400">
                          Illustrative monthly trend
                        </p>
                      </div>
                      <TrendingUp
                        size={17}
                        className="text-emerald-600"
                      />
                    </div>
                    <MiniChart />
                    <div className="mt-3 flex justify-between text-[9px] text-slate-400">
                      <span>Week 1</span>
                      <span>Week 2</span>
                      <span>Week 3</span>
                      <span>Week 4</span>
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-100 bg-white p-3 sm:p-4">
                    <p className="text-xs font-bold text-[#071B2D]">
                      Recent Activity
                    </p>
                    <div className="mt-4 space-y-4">
                      {activities.map((activity) => {
                        const Icon = activity.icon;

                        return (
                          <div
                            key={activity.name}
                            className="flex items-center gap-2"
                          >
                            <div
                              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${activity.color}`}
                            >
                              <Icon size={14} />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-[10px] font-semibold text-slate-700">
                                {activity.name}
                              </p>
                              <p className="text-[9px] text-slate-400">
                                {activity.detail}
                              </p>
                            </div>
                            <span className="text-[9px] font-semibold text-slate-600">
                              {activity.amount}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </>
            )}

            {activeTab === "Deliveries" && (
              <div className="mt-4 rounded-xl border border-slate-100 bg-white p-4 sm:p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-bold text-[#071B2D]">
                      Delivery Overview
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      Sample delivery activity
                    </p>
                  </div>
                  <Truck className="text-cyan-700" size={22} />
                </div>

                <div className="mt-6 grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-cyan-50 p-4">
                    <p className="text-xs text-slate-500">Recorded</p>
                    <p className="mt-2 text-2xl font-bold text-cyan-800">
                      186
                    </p>
                  </div>
                  <div className="rounded-xl bg-emerald-50 p-4">
                    <p className="text-xs text-slate-500">Activity</p>
                    <p className="mt-2 text-2xl font-bold text-emerald-800">
                      Daily
                    </p>
                  </div>
                </div>

                <div className="mt-6 space-y-4">
                  {["Morning delivery records", "Afternoon delivery records", "Customer delivery history"].map(
                    (label, index) => (
                      <div key={label}>
                        <div className="flex justify-between gap-2 text-xs">
                          <span className="text-slate-600">{label}</span>
                          <span className="font-semibold text-slate-700">
                            {["78", "64", "44"][index]}
                          </span>
                        </div>
                        <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-teal-500 to-cyan-400"
                            style={{
                              width: `${[78, 64, 44][index]}%`,
                            }}
                          />
                        </div>
                      </div>
                    )
                  )}
                </div>
              </div>
            )}

            {activeTab === "Payments" && (
              <div className="mt-4 rounded-xl border border-slate-100 bg-white p-4 sm:p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-bold text-[#071B2D]">
                      Payment Overview
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      Sample payment records
                    </p>
                  </div>
                  <Wallet className="text-emerald-700" size={22} />
                </div>

                <div className="mt-5 rounded-xl bg-gradient-to-r from-[#071B2D] to-[#087E80] p-5 text-white">
                  <p className="text-xs text-white/70">
                    Illustrative monthly collection
                  </p>
                  <p className="mt-2 text-3xl font-bold">₹48,250</p>
                  <div className="mt-3 flex items-center gap-2 text-xs text-white/80">
                    <ArrowUpRight size={15} />
                    Payment records overview
                  </div>
                </div>

                <div className="mt-5 space-y-3">
                  {[
                    ["Customer payments", "₹32,500"],
                    ["Other recorded collections", "₹15,750"],
                  ].map(([label, amount]) => (
                    <div
                      key={label}
                      className="flex items-center justify-between border-b border-slate-100 pb-3 text-xs"
                    >
                      <span className="text-slate-500">{label}</span>
                      <span className="font-semibold text-slate-700">
                        {amount}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <p className="mt-3 text-center text-[9px] text-slate-400">
              Preview only · Sample figures · Not connected to live data
            </p>
          </div>
        </div>
      </div>

      {/* Floating notification */}
      <div className="absolute -right-2 top-20 hidden animate-[float_4s_ease-in-out_infinite] rounded-2xl border border-white/70 bg-white/95 p-3 shadow-xl sm:block lg:-right-8">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-emerald-50 p-2 text-emerald-700">
            <CheckCircle2 size={19} />
          </div>
          <div>
            <p className="text-xs font-bold text-[#071B2D]">
              Business organized
            </p>
            <p className="mt-1 text-[10px] text-slate-400">
              One place for your records
            </p>
          </div>
        </div>
      </div>

      <div className="absolute -bottom-5 -left-3 hidden animate-[float_5s_ease-in-out_infinite] rounded-2xl border border-white/70 bg-white p-3 shadow-xl sm:block lg:-left-8">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-cyan-50 p-2 text-cyan-700">
            <Droplets size={19} />
          </div>
          <div>
            <p className="text-xs font-bold text-[#071B2D]">
              Jar management
            </p>
            <p className="mt-1 text-[10px] text-slate-400">
              Track business inventory
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function DashboardPreviewPage() {
  useEffect(() => {
    const title =
      "Dashboard Preview | Water Delivery Management Software – Amrit Jal";

    const description =
      "Explore the Amrit Jal dashboard preview. See how water jar suppliers can organize customers, delivery records, jar inventory, payments and business activity.";

    const canonicalUrl = `${window.location.origin}/dashboard-preview`;

    document.title = title;

    const setMeta = (attribute, key, content) => {
      let element = document.querySelector(
        `meta[${attribute}="${key}"]`
      );

      if (!element) {
        element = document.createElement("meta");
        element.setAttribute(attribute, key);
        document.head.appendChild(element);
      }

      element.setAttribute("content", content);
    };

    setMeta("name", "description", description);
    setMeta("name", "robots", "index, follow");
    setMeta("property", "og:title", title);
    setMeta("property", "og:description", description);
    setMeta("property", "og:type", "website");
    setMeta("property", "og:url", canonicalUrl);
    setMeta("property", "og:site_name", "Amrit Jal");
    setMeta("name", "twitter:card", "summary_large_image");
    setMeta("name", "twitter:title", title);
    setMeta("name", "twitter:description", description);

    let canonical = document.querySelector(
      'link[rel="canonical"]'
    );

    if (!canonical) {
      canonical = document.createElement("link");
      canonical.rel = "canonical";
      document.head.appendChild(canonical);
    }

    canonical.href = canonicalUrl;

    const structuredData = {
      "@context": "https://schema.org",
      "@type": "WebPage",
      name: title,
      description,
      url: canonicalUrl,
      isPartOf: {
        "@type": "WebSite",
        name: "Amrit Jal",
      },
      about: {
        "@type": "SoftwareApplication",
        name: "Amrit Jal",
        applicationCategory: "BusinessApplication",
        description:
          "Water delivery and jar business management software.",
      },
    };

    let schema = document.querySelector(
      'script[data-page-schema="dashboard-preview"]'
    );

    if (!schema) {
      schema = document.createElement("script");
      schema.type = "application/ld+json";
      schema.setAttribute(
        "data-page-schema",
        "dashboard-preview"
      );
      document.head.appendChild(schema);
    }

    schema.textContent = JSON.stringify(structuredData);

    return () => {
      schema.remove();
    };
  }, []);

  return (
    <>
      <style>{`
        @keyframes float {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-12px); }
        }

        @keyframes drift {
          0%, 100% { transform: translate3d(0, 0, 0) scale(1); }
          50% { transform: translate3d(20px, -18px, 0) scale(1.08); }
        }

        @keyframes revealUp {
          from { opacity: 0; transform: translateY(24px); }
          to { opacity: 1; transform: translateY(0); }
        }

        @keyframes barGrow {
          from { transform: scaleY(0); }
          to { transform: scaleY(1); }
        }

        .dashboard-float {
          animation: float 6s ease-in-out infinite;
        }

        .hero-orb {
          animation: drift 9s ease-in-out infinite;
        }

        .reveal-up {
          animation: revealUp .8s ease both;
        }

        .chart-bar {
          transform-origin: bottom;
          animation: barGrow .8s ease-out both;
        }

        @media (prefers-reduced-motion: reduce) {
          .dashboard-float,
          .hero-orb,
          .reveal-up,
          .chart-bar {
            animation: none !important;
          }
        }
      `}</style>

      <LandingNavbar />

      <main className="overflow-hidden bg-white text-slate-800">
        {/* Unique Hero */}
        <section className="relative isolate overflow-hidden bg-[#050F1B] px-4 pb-24 pt-16 text-white sm:px-6 lg:pb-36 lg:pt-24">
          <div className="hero-orb absolute -right-32 -top-32 -z-10 h-[500px] w-[500px] rounded-full bg-cyan-500/20 blur-[120px]" />
          <div className="hero-orb absolute -bottom-52 -left-20 -z-10 h-[450px] w-[450px] rounded-full bg-blue-600/20 blur-[120px]" />

          <div className="mx-auto max-w-7xl">
            <div className="grid items-center gap-16 lg:grid-cols-[0.85fr_1.15fr]">
              <div className="reveal-up">
                <div className="inline-flex items-center gap-2 rounded-full border border-cyan-300/20 bg-cyan-300/10 px-4 py-2 text-xs font-semibold tracking-wide text-cyan-200">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-teal-300" />
                  A closer look at Amrit Jal
                </div>

                <h1 className="mt-7 max-w-xl text-4xl font-bold leading-[1.12] tracking-tight sm:text-5xl lg:text-6xl">
                  Your Entire
                  <span className="block bg-gradient-to-r from-cyan-300 via-teal-300 to-emerald-300 bg-clip-text text-transparent">
                    Water Business.
                  </span>
                  One Dashboard.
                </h1>

                <p className="mt-7 max-w-lg text-base leading-8 text-slate-300 sm:text-lg">
                  A clear view of your customers, deliveries,
                  jar inventory and payments. Explore how
                  Amrit Jal brings your water delivery business
                  records together.
                </p>

                <div className="mt-9 flex flex-wrap gap-4">
                  <Link
                    to="/signup"
                    className="group inline-flex items-center gap-3 rounded-xl bg-[#13B8BA] px-6 py-3.5 font-semibold text-[#061522] transition hover:-translate-y-1 hover:bg-cyan-300"
                  >
                    Start Managing
                    <ArrowRight
                      size={18}
                      className="transition group-hover:translate-x-1"
                    />
                  </Link>

                  <Link
                    to="/features"
                    className="inline-flex items-center gap-2 rounded-xl border border-white/20 px-6 py-3.5 font-semibold text-white transition hover:border-cyan-300/50 hover:bg-white/5"
                  >
                    Explore Features
                  </Link>
                </div>

                <div className="mt-12 flex flex-wrap gap-7 border-t border-white/10 pt-7">
                  <div>
                    <p className="text-2xl font-bold text-white">
                      01
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      Centralized dashboard
                    </p>
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-white">
                      02
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      Organized business records
                    </p>
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-white">
                      03
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      Clear business overview
                    </p>
                  </div>
                </div>
              </div>

              <div className="reveal-up lg:pl-4">
                <DashboardMockup />
              </div>
            </div>
          </div>

          <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-20 bg-gradient-to-t from-white to-transparent" />
        </section>

        {/* Dashboard intro */}
        <section className="px-4 py-16 sm:px-6 lg:py-24">
          <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-2 lg:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-teal-700">
                More clarity. Less clutter.
              </p>
              <h2 className="mt-4 text-3xl font-bold leading-tight tracking-tight text-[#071B2D] sm:text-4xl lg:text-5xl">
                Everything important,
                <span className="block text-teal-700">
                  within your reach.
                </span>
              </h2>
            </div>

            <p className="max-w-xl text-base leading-8 text-slate-600 lg:pb-2">
              Instead of checking multiple registers and
              scattered records, use a centralized dashboard
              to review the important parts of your water jar
              delivery business.
            </p>
          </div>
        </section>

        {/* Feature showcase - editorial layout */}
        <section className="bg-[#F5F9FA] px-4 py-16 sm:px-6 lg:py-24">
          <div className="mx-auto max-w-7xl">
            <div className="mb-12 flex flex-wrap items-end justify-between gap-5">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-teal-700">
                  Dashboard capabilities
                </p>
                <h2 className="mt-3 text-3xl font-bold text-[#071B2D] sm:text-4xl">
                  A workspace built around your business
                </h2>
              </div>

              <Link
                to="/features"
                className="inline-flex items-center gap-2 text-sm font-semibold text-teal-700 hover:text-teal-900"
              >
                View all features
                <ArrowUpRight size={17} />
              </Link>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {features.map((feature, index) => {
                const Icon = feature.icon;

                return (
                  <article
                    key={feature.number}
                    className={`group relative overflow-hidden rounded-3xl border border-slate-200 bg-white p-7 transition duration-500 hover:-translate-y-1 hover:shadow-xl sm:p-9 ${
                      index === 0 || index === 3
                        ? "md:min-h-64"
                        : "md:min-h-64"
                    }`}
                  >
                    <div className="absolute -right-12 -top-12 h-40 w-40 rounded-full bg-teal-50 transition duration-500 group-hover:scale-150" />

                    <div className="relative flex h-full flex-col">
                      <div className="flex items-start justify-between">
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E8F7F5] text-teal-700">
                          <Icon size={23} />
                        </div>
                        <span className="text-sm font-bold tracking-widest text-slate-300">
                          {feature.number}
                        </span>
                      </div>

                      <div className="mt-8 max-w-md">
                        <h3 className="text-xl font-bold text-[#071B2D]">
                          {feature.title}
                        </h3>
                        <p className="mt-3 text-sm leading-7 text-slate-600">
                          {feature.description}
                        </p>
                      </div>

                      <div className="mt-6 flex items-center gap-2 text-xs font-semibold text-teal-700">
                        Explore dashboard
                        <ArrowRight
                          size={15}
                          className="transition group-hover:translate-x-1"
                        />
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Visual statement */}
        <section className="relative overflow-hidden bg-[#071B2D] px-4 py-20 text-white sm:px-6 lg:py-28">
          <div className="absolute -right-32 top-0 h-96 w-96 rounded-full bg-teal-400/10 blur-[100px]" />

          <div className="relative mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-2">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-teal-300">
                Designed for daily operations
              </p>

              <h2 className="mt-5 text-3xl font-bold leading-tight sm:text-4xl lg:text-5xl">
                From daily activity
                <span className="block text-teal-300">
                  to business clarity.
                </span>
              </h2>

              <p className="mt-6 max-w-xl leading-8 text-slate-300">
                Every customer, delivery and payment contributes
                to your business records. Amrit Jal helps bring
                these records into a more structured workflow.
              </p>

              <Link
                to="/how-it-works"
                className="mt-8 inline-flex items-center gap-2 font-semibold text-teal-300 transition hover:text-white"
              >
                See how it works
                <ArrowRight size={18} />
              </Link>
            </div>

            <div className="relative">
              <div className="absolute inset-0 rounded-full bg-teal-400/10 blur-3xl" />

              <div className="relative space-y-3">
                {[
                  {
                    title: "Customer Records",
                    description: "Keep customer information organized",
                    icon: Users,
                    width: "100%",
                  },
                  {
                    title: "Delivery Management",
                    description: "Review daily delivery activities",
                    icon: Truck,
                    width: "88%",
                  },
                  {
                    title: "Jar Inventory",
                    description: "Monitor jar-related transactions",
                    icon: Package,
                    width: "76%",
                  },
                  {
                    title: "Payment Records",
                    description: "Review customer payment information",
                    icon: Wallet,
                    width: "64%",
                  },
                ].map((item, index) => {
                  const Icon = item.icon;

                  return (
                    <div
                      key={item.title}
                      className="group flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.06] p-4 backdrop-blur transition hover:border-teal-300/40 hover:bg-white/10 sm:p-5"
                      style={{
                        width: item.width,
                        marginLeft: index % 2 === 1 ? "auto" : "0",
                      }}
                    >
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-300/10 text-teal-300">
                        <Icon size={21} />
                      </div>

                      <div className="min-w-0">
                        <p className="font-semibold text-white">
                          {item.title}
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                          {item.description}
                        </p>
                      </div>

                      <CheckCircle2
                        size={17}
                        className="ml-auto shrink-0 text-teal-300 opacity-70"
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="px-4 py-16 sm:px-6 lg:py-24">
          <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[0.8fr_1.2fr]">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-teal-700">
                Need to know more?
              </p>
              <h2 className="mt-4 text-3xl font-bold leading-tight text-[#071B2D] sm:text-4xl">
                Dashboard Preview FAQs
              </h2>
              <p className="mt-5 leading-8 text-slate-600">
                Understand what the dashboard preview shows and
                how Amrit Jal supports your business workflow.
              </p>

              <Link
                to="/contact"
                className="mt-7 inline-flex items-center gap-2 font-semibold text-teal-700 hover:text-teal-900"
              >
                Contact us
                <ArrowRight size={17} />
              </Link>
            </div>

            <div className="space-y-3">
              {faqs.map((faq) => (
                <details
                  key={faq.question}
                  className="group rounded-2xl border border-slate-200 bg-white p-5 transition open:border-teal-200 open:shadow-sm"
                >
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-[#071B2D]">
                    {faq.question}
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-lg text-slate-500 transition group-open:rotate-45 group-open:bg-teal-50 group-open:text-teal-700">
                      +
                    </span>
                  </summary>

                  <p className="mt-4 border-t border-slate-100 pt-4 text-sm leading-7 text-slate-600">
                    {faq.answer}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="px-4 pb-16 sm:px-6 lg:pb-24">
          <div className="relative mx-auto max-w-7xl overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#071B2D] via-[#0B3547] to-[#087E80] px-6 py-16 text-center text-white sm:px-12 lg:py-20">
            <div className="hero-orb absolute -right-20 -top-28 h-72 w-72 rounded-full bg-cyan-300/20 blur-3xl" />

            <div className="relative mx-auto max-w-3xl">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-white/20 bg-white/10 text-teal-200">
                <Droplets size={28} />
              </div>

              <h2 className="mt-7 text-3xl font-bold sm:text-4xl lg:text-5xl">
                Bring Your Water Business Together.
              </h2>

              <p className="mx-auto mt-5 max-w-2xl leading-8 text-white/75">
                Explore Amrit Jal and take a more organized
                approach to managing your water jar delivery
                business.
              </p>

              <div className="mt-8 flex flex-wrap justify-center gap-4">
                <Link
                  to="/signup"
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-7 py-3.5 font-semibold text-[#071B2D] transition hover:-translate-y-1 hover:bg-cyan-50"
                >
                  Get Started
                  <ArrowRight size={18} />
                </Link>

                <Link
                  to="/pricing"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/30 px-7 py-3.5 font-semibold text-white transition hover:bg-white/10"
                >
                  View Pricing
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Related Pages */}
        <section className="border-t border-slate-100 px-4 py-8 sm:px-6">
          <div className="mx-auto flex max-w-7xl flex-wrap justify-center gap-x-8 gap-y-4 text-sm">
            <Link to="/features" className="text-slate-500 hover:text-teal-700">
              Features
            </Link>
            <Link to="/how-it-works" className="text-slate-500 hover:text-teal-700">
              How It Works
            </Link>
            <Link to="/pricing" className="text-slate-500 hover:text-teal-700">
              Pricing
            </Link>
            <Link to="/solutions/water-jar-suppliers" className="text-slate-500 hover:text-teal-700">
              Water Jar Suppliers
            </Link>
          </div>
        </section>
      </main>

      <LandingFooter />
    </>
  );
}

export default DashboardPreviewPage;
