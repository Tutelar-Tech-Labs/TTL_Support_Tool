import { useState } from "react";
import EngineerLayout from "../common/EngineerLayout";
import { useTheme } from "../../context/ThemeContext";
import { useNavigate, useSearchParams } from "react-router-dom";
import CentralTabBar, { TABS } from "./CentralTabBar";
import TabCardGrid from "./TabCardGrid";
import TicketsBrowser from "./TicketsBrowser";
import CustomerFeedbackPanel from "./CustomerFeedbackPanel";
import ProjectsBrowser from "./ProjectsBrowser";

/* ────────────────────────────────────────────────────────────
   TAB CONTENT
   ──────────────────────────────────────────────────────────── */
function TabContent({ tab, navigate, activeSection, setActiveSection }) {
  if (tab.component === "dashboard-embedded") {
    return <div className="p-6 md:p-8 max-w-[1400px] mx-auto w-full" />;
  }

  if (tab.id === "customer-engagement" && activeSection === "tickets") {
    return <TicketsBrowser onBack={() => setActiveSection(null)} />;
  }
  if (tab.id === "customer-engagement" && activeSection === "feedback") {
    return <CustomerFeedbackPanel onBack={() => setActiveSection(null)} />;
  }
  if (tab.id === "projects") {
    return <ProjectsBrowser />;
  }

  return <TabCardGrid tab={tab} navigate={navigate} onAction={setActiveSection} />;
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
            activeSection={activeSection}
            setActiveSection={setActiveSection}
          />
        </div>

      </div>
    </EngineerLayout>
  );
}
