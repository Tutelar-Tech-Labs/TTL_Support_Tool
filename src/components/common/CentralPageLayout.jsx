import { useNavigate } from "react-router-dom";
import EngineerLayout from "./EngineerLayout";
import CentralTabBar from "../engineer/CentralTabBar";
import { useTheme } from "../../context/ThemeContext";

/**
 * Wraps a "level 2" page (reached directly from an Engineer Central tab's
 * cards, e.g. Projects → Project List) with the same sticky tab bar Engineer
 * Central uses, so the nav bar persists one level deep. Pages nested further
 * (e.g. an individual project workspace) should use EngineerLayout directly
 * with a back button instead.
 */
export default function CentralPageLayout({ activeTabId, children }) {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();

  const handleTabClick = (tabId) => {
    navigate(tabId === "dashboard" ? "/engineer/dashboard" : `/engineer/dashboard?tab=${tabId}`);
  };

  return (
    <EngineerLayout>
      <div className="flex flex-col min-h-screen">
        <CentralTabBar
          activeTabId={activeTabId}
          onTabClick={handleTabClick}
          theme={theme}
          toggleTheme={toggleTheme}
        />
        <div className="flex-1 bg-gradient-to-br from-slate-50 to-slate-100 dark:from-servicenow dark:via-servicenow dark:to-servicenow">
          {children}
        </div>
      </div>
    </EngineerLayout>
  );
}
