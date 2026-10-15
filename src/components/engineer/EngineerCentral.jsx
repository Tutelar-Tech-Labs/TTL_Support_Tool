import { useState } from "react";
import EngineerLayout from "../common/EngineerLayout";
import { useTheme } from "../../context/ThemeContext";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import CentralTabBar, { TABS } from "./CentralTabBar";
import TicketsBrowser from "./TicketsBrowser";
import CustomerFeedbackPanel from "./CustomerFeedbackPanel";

/* ────────────────────────────────────────────────────────────
   OPTION CARD – uses app's real gradient/border tokens
   ──────────────────────────────────────────────────────────── */
function OptionCard({ card, onClick }) {
  const Icon = card.icon;
  return (
    <div
      onClick={onClick}
      className={`group relative rounded-xl p-5 flex flex-col gap-2
        bg-gradient-to-r from-[#91C4A4]/10 to-[#94BBE9]/10 backdrop-blur-md
        dark:bg-servicenow-light
        border border-gray-200 dark:border-servicenow-dark
        shadow-sm
        transition-all duration-200
        hover:border-primary-500/60 dark:hover:border-primary-500/50
        hover:shadow-md hover:-translate-y-0.5
        ${onClick ? "cursor-pointer" : "cursor-default"}`}
    >
      {/* thin top accent shown on hover */}
      <div className="absolute inset-x-0 top-0 h-[2px] rounded-t-xl bg-primary-500 opacity-0 group-hover:opacity-100 transition-opacity duration-200" />

      <div className="flex items-start justify-between gap-3">
        <h3 className="font-semibold text-gray-900 dark:text-white text-sm leading-snug">
          {card.title}
        </h3>
        {(card.navigate || card.action) && (
          <ChevronRight className="w-4 h-4 text-gray-400 dark:text-slate-500 group-hover:text-primary-500 transition-colors shrink-0 mt-0.5" />
        )}
      </div>

      <p className="text-xs text-gray-500 dark:text-slate-400 leading-relaxed">
        {card.desc}
      </p>

      {card.subLinks && card.subLinks.length > 0 && (
        <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1">
          {card.subLinks.map((sl, i) => (
            <span
              key={i}
              className="text-[11px] text-primary-500 dark:text-primary-400 hover:underline cursor-pointer transition-colors"
            >
              {sl.label}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

/* ────────────────────────────────────────────────────────────
   TAB CONTENT
   ──────────────────────────────────────────────────────────── */
function TabContent({ tab, navigate, userRole, activeSection, setActiveSection }) {
  if (tab.component === "dashboard-embedded") {
    return <div className="p-6 md:p-8 max-w-[1400px] mx-auto w-full" />;
  }

  if (tab.id === "customer-engagement" && activeSection === "tickets") {
    return <TicketsBrowser onBack={() => setActiveSection(null)} />;
  }
  if (tab.id === "customer-engagement" && activeSection === "feedback") {
    return <CustomerFeedbackPanel onBack={() => setActiveSection(null)} />;
  }

  return (
    <div className="p-6 md:p-8 max-w-[1400px] mx-auto w-full">
      {/* Breadcrumb badge */}
      <div className="mb-5">
        <span className="text-xs font-semibold px-3 py-1.5 rounded-full bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 border border-primary-200 dark:border-primary-800">
          {tab.label}
        </span>
      </div>

      {/* Big question heading */}
      <h1 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-white leading-tight mb-6">
        {tab.question}
      </h1>

      {/* Purpose box – matches app's info-box style */}
      <div className="bg-white dark:bg-servicenow-light border border-gray-200 dark:border-servicenow-dark border-l-4 border-l-primary-500 rounded-lg p-4 mb-8 max-w-2xl shadow-sm">
        <p className="text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wider mb-1">
          Purpose of this tab
        </p>
        <p className="text-sm text-gray-600 dark:text-slate-300 leading-relaxed">
          {tab.purpose}
        </p>
      </div>

      {/* Cards grid – no repeated section heading */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {tab.cards.map((card, idx) => (
          <OptionCard
            key={idx}
            card={card}
            onClick={
              card.action
                ? () => setActiveSection(card.action)
                : card.navigate
                ? () => navigate(card.navigate)
                : undefined
            }
          />
        ))}
      </div>
    </div>
  );
}

/* ────────────────────────────────────────────────────────────
   MAIN – EngineerCentral
   ──────────────────────────────────────────────────────────── */
export default function EngineerCentral() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get("tab");
  const [activeTab, setActiveTab] = useState(
    TABS.some((t) => t.id === initialTab) ? initialTab : "dashboard"
  );
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const userRole = localStorage.getItem("userRole");
  const [activeSection, setActiveSection] = useState(null);

  const currentTab = TABS.find((t) => t.id === activeTab) || TABS[0];

  const handleTabClick = (tabId) => {
    setActiveTab(tabId);
    setActiveSection(null);
    setSearchParams(tabId === "dashboard" ? {} : { tab: tabId });
  };

  return (
    <EngineerLayout>
      <div className="flex flex-col min-h-screen">

        <CentralTabBar
          activeTabId={activeTab}
          onTabClick={handleTabClick}
          theme={theme}
          toggleTheme={toggleTheme}
        />

        {/* ── BODY ─────────────────────────────────────────────────── */}
        <div className="flex-1 bg-gradient-to-br from-slate-50 to-slate-100 dark:from-servicenow dark:via-servicenow dark:to-servicenow">
          <TabContent
            tab={currentTab}
            navigate={navigate}
            userRole={userRole}
            activeSection={activeSection}
            setActiveSection={setActiveSection}
          />
        </div>

      </div>
    </EngineerLayout>
  );
}
