import { useNavigate } from "react-router-dom";
import EngineerLayout from "../../../components/common/EngineerLayout";
import TabCardGrid from "../../../components/engineer/TabCardGrid";
import { TABS } from "../../../components/engineer/CentralTabBar";

/**
 * Standalone "Projects & POCs" landing page reached from the sidebar —
 * same heading/purpose/cards as Engineer Central's "Projects & POCs" tab,
 * but outside Engineer Central, so no tab bar is shown.
 */
export default function ProjectsPocsHubPage() {
  const navigate = useNavigate();
  const tab = TABS.find((t) => t.id === "projects");

  return (
    <EngineerLayout>
      <TabCardGrid tab={tab} navigate={navigate} />
    </EngineerLayout>
  );
}
