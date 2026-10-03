import { useState } from "react";
import EngineerLayout from "../common/EngineerLayout";
import { useTheme } from "../../context/ThemeContext";
import { useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  TrendingUp,
  Star,
  Building2,
  MessageSquare,
  FileText,
  Ticket,
  Layers,
  Link as LinkIcon,
  AlertTriangle,
  MessageCircle,
  BookOpen,
  GraduationCap,
  Award,
  Target,
  Zap,
  Shield,
  Clock,
  ChevronRight,
  CalendarDays,
  Banknote,
  Receipt,
  Laptop,
  Megaphone,
  Globe,
  Lightbulb,
  Trophy,
  CalendarCheck,
  GitMerge,
  Settings2,
  ArrowUpCircle,
  HandHelping,
  Heart,
  CheckCircle,
  Sun,
  Moon,
  FolderKanban,
  FileSpreadsheet,
  Library,
} from "lucide-react";
import EngineerDashboard from "./EngineerDashboard";
import AdminDashboard from "../admin/AdminDashboard";

/* ────────────────────────────────────────────────────────────
   DATA – exactly what's in the handwritten notes, nothing extra
   ──────────────────────────────────────────────────────────── */
const TABS = [
  {
    id: "dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
    question: "What do I need to work on today?",
    purpose:
      "A personalised landing page showing your daily summary, priorities, pending work, and quick insights.",
    component: "dashboard-embedded",
  },
  {
    id: "customer-engagement",
    label: "Customer Engagement",
    icon: Users,
    question: "Which customer activities am I responsible for?",
    purpose:
      "Manage all customer-facing activities, deliverables, support work, and ongoing engagements.",
    cards: [
      {
        title: "My Tickets",
        desc: "Everything assigned to you across customers, sorted by due date.",
        icon: Ticket,
        navigate: "/engineer/dashboard",
      },
      {
        title: "Projects",
        desc: "All projects you are delivering, with phase and progress.",
        icon: Layers,
        navigate: "/engineer/projects",
      },
      {
        title: "POCs",
        desc: "Active proof-of-concept trackers with milestones, tasks and success criteria.",
        icon: LinkIcon,
        navigate: "/engineer/pocs",
      },
      {
        title: "Customer Engagements",
        desc: "Track all ongoing customer engagements and interactions.",
        icon: Users,
        subLinks: [
          { label: "New Feature guided" },
          { label: "New Feature session w/ Interns" },
        ],
      },
      {
        title: "Escalations",
        desc: "Monitor and manage active escalations and key calls.",
        icon: AlertTriangle,
        subLinks: [
          { label: "Managers joined in calls" },
          { label: "Non Tech From OEM joined" },
        ],
      },
      {
        title: "Customer Feedback",
        desc: "Feedback, ratings, and comments shared by customers about your work.",
        icon: MessageCircle,
      },
    ],
  },
  {
    id: "projects",
    label: "Projects",
    icon: FolderKanban,
    question: "What are my active customer project trackers?",
    purpose:
      "Create and track customer project delivery using templates — milestones, tasks, prerequisites, discovery, questions/TAC and go-live, all pulled from the existing customer and employee databases.",
    cards: [
      {
        title: "Project List",
        desc: "All projects you are delivering, with phase, status and progress.",
        icon: Layers,
        navigate: "/engineer/projects",
      },
      {
        title: "Create Project",
        desc: "Start a new project from a template, or blank, for a selected customer.",
        icon: FolderKanban,
        navigate: "/engineer/projects/new",
      },
      {
        title: "Project Templates",
        desc: "Manage reusable baseline templates (e.g. NGFW, Prisma Access) — editing a project never changes the template.",
        icon: FileSpreadsheet,
        navigate: "/engineer/project-templates",
      },
    ],
  },
  {
    id: "pocs",
    label: "POCs",
    icon: LinkIcon,
    question: "What are my active proof-of-concept trackers?",
    purpose:
      "Create and track proof-of-concept engagements using the same template-based tracker used for projects.",
    cards: [
      {
        title: "POC List",
        desc: "All active and past proof-of-concept trackers.",
        icon: LinkIcon,
        navigate: "/engineer/pocs",
      },
      {
        title: "Create POC",
        desc: "Start a new POC from a template, or blank, for a selected customer.",
        icon: FolderKanban,
        navigate: "/engineer/pocs/new",
      },
      {
        title: "POC Templates",
        desc: "Manage reusable baseline POC templates.",
        icon: FileSpreadsheet,
        navigate: "/engineer/project-templates",
      },
    ],
  },
  {
    id: "growth",
    label: "Growth",
    icon: TrendingUp,
    question: "How can I improve my technical and professional skills?",
    purpose:
      "Build technical expertise, improve soft skills, track learning, certifications, and career development.",
    cards: [
      {
        title: "Soft Skill",
        desc: "Communication, presentation, and interpersonal skill development resources.",
        icon: MessageSquare,
      },
      {
        title: "OEM 1",
        desc: "Deep-dive learning paths for your primary OEM.",
        icon: BookOpen,
        subLinks: [
          { label: "Product / Tech – Feature" },
          { label: "Product / Tech – Pitch" },
          { label: "Product / Tech – Compare" },
        ],
      },
      {
        title: "OEM 2",
        desc: "Deep-dive learning paths for your secondary OEM.",
        icon: BookOpen,
        subLinks: [
          { label: "Product / Tech – Feature" },
          { label: "Product / Tech – Pitch" },
          { label: "Product / Tech – Compare" },
        ],
      },
      {
        title: "Certification",
        desc: "Track your active certifications and upcoming exams.",
        icon: Award,
      },
      {
        title: "Learning",
        desc: "Curated learning resources, courses, and recommended reading.",
        icon: GraduationCap,
      },
      {
        title: "KT Goals",
        desc: "Knowledge transfer targets and development objectives.",
        icon: Target,
      },
    ],
  },
  {
    id: "customer-success",
    label: "Customer Success",
    icon: Star,
    question: "What value have I delivered to my customers?",
    purpose:
      "Measure the value delivered to customers and showcase engineer contributions beyond day-to-day support.",
    cards: [
      {
        title: "New Feature",
        desc: "New features you have introduced or demonstrated to customers.",
        icon: Zap,
      },
      {
        title: "Escalation / Business Impact",
        desc: "Escalations resolved and their business impact. Calls & PO.",
        icon: AlertTriangle,
      },
      {
        title: "PAN-OS Calls",
        desc: "PAN-OS upgrade activities and related customer calls.",
        icon: Shield,
      },
      {
        title: "Vulnerability Calls",
        desc: "Vulnerability remediation activities and related customer calls.",
        icon: Shield,
      },
      {
        title: "Time Spent on Customers",
        desc: "A breakdown of time invested per customer for the current period.",
        icon: Clock,
      },
    ],
  },
  {
    id: "my-office",
    label: "My Office",
    icon: Building2,
    question: "Where can I access my HR and office-related information?",
    purpose:
      "Access employee services, HR activities, company assets, and personal information.",
    cards: [
      {
        title: "Leave",
        desc: "Apply for leave and see your balance.",
        icon: CalendarDays,
        navigate: "/leave/my",
      },
      {
        title: "Attendance",
        desc: "Daily check-in and check-out record.",
        icon: CalendarCheck,
        navigate: "/attendance/dashboard",
      },
      {
        title: "Holidays",
        desc: "Company holiday calendar for the year.",
        icon: Globe,
        navigate: "/holidays",
      },
      {
        title: "Payslips",
        desc: "Monthly payslips available for download.",
        icon: Banknote,
      },
      {
        title: "Expense Claim / History",
        desc: "Submit a new expense claim or view past claims and their approval status.",
        icon: Receipt,
        navigate: "/employee/reimbursement",
      },
      {
        title: "Assets Assigned",
        desc: "Laptop, devices, and licenses assigned to you.",
        icon: Laptop,
      },
    ],
  },
  {
    id: "community",
    label: "Community",
    icon: MessageSquare,
    question: "How do I connect, collaborate, and stay updated?",
    purpose:
      "Foster collaboration, communication, recognition, and knowledge sharing across the organisation.",
    cards: [
      {
        title: "Announcements",
        desc: "Company and team updates.",
        icon: Megaphone,
      },
      {
        title: "Discussion Forum",
        desc: "Ask questions and discuss with other engineers.",
        icon: MessageCircle,
      },
      {
        title: "Knowledge Sharing",
        desc: "Tips, write-ups, and lessons learned from the field.",
        icon: Lightbulb,
      },
      {
        title: "Engineer Spotlight",
        desc: "Engineers recognised this month.",
        icon: Trophy,
      },
      {
        title: "Achievements",
        desc: "Badges, milestones, and awards.",
        icon: Award,
      },
      {
        title: "Events",
        desc: "Workshops, webinars, and team events.",
        icon: CalendarDays,
      },
    ],
  },
  {
    id: "process-overview",
    label: "Process Overview",
    icon: FileText,
    question: "How should I perform a task or follow a standard process?",
    purpose:
      "Provide standard operating procedures, delivery processes, implementation guides, and company standards.",
    cards: [
      {
        title: "Project Lifecycle",
        desc: "End-to-end project delivery process and stage gates.",
        icon: GitMerge,
      },
      {
        title: "POC Process",
        desc: "Standard process for running proof-of-concept engagements.",
        icon: CheckCircle,
      },
      {
        title: "Ticket Handling",
        desc: "How to handle, triage, and resolve support tickets.",
        icon: Ticket,
      },
      {
        title: "Escalation Process",
        desc: "When and how to escalate a customer issue.",
        icon: AlertTriangle,
      },
      {
        title: "Change Management",
        desc: "Process for managing change requests and approvals.",
        icon: Settings2,
      },
      {
        title: "Health Check Process",
        desc: "Steps and checklists for customer health checks.",
        icon: Heart,
      },
      {
        title: "Upgrade Procedure",
        desc: "Standard procedure for customer upgrade activities.",
        icon: ArrowUpCircle,
      },
      {
        title: "Asset & Leave Process",
        desc: "Procedures for asset requests and leave applications.",
        icon: HandHelping,
      },
    ],
  },
  {
    id: "resources",
    label: "Resources",
    icon: Library,
    question: "Where can I find shared reference material?",
    purpose:
      "Central place for shared documents, templates, OEM reference material, and other resources used across engagements.",
    cards: [
      {
        title: "Project & POC Templates",
        desc: "Reusable baseline templates for project and POC trackers.",
        icon: FileSpreadsheet,
        navigate: "/engineer/project-templates",
      },
      {
        title: "OEM Documentation",
        desc: "Vendor documentation and reference links by technology.",
        icon: BookOpen,
      },
      {
        title: "Shared Drive",
        desc: "Links to shared folders for customer deliverables and internal docs.",
        icon: LinkIcon,
      },
    ],
  },
];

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
        {card.navigate && (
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
function TabContent({ tab, navigate, userRole }) {
  if (tab.component === "dashboard-embedded") {
    if (userRole === "admin") {
      return <AdminDashboard embedded />;
    }
    return <EngineerDashboard embedded />;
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
            onClick={card.navigate ? () => navigate(card.navigate) : undefined}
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
  const [activeTab, setActiveTab] = useState("dashboard");
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const userRole = localStorage.getItem("userRole");

  const currentTab = TABS.find((t) => t.id === activeTab) || TABS[0];

  return (
    <EngineerLayout>
      <div className="flex flex-col min-h-screen">

        {/* ── TAB BAR ──────────────────────────────────────────────── */}
        <div className="sticky top-0 z-30 bg-white dark:bg-servicenow-dark border-b border-gray-200 dark:border-servicenow-light shadow-sm">
          {/* Outer wrapper clips the scroll so it never spills into the sidebar */}
          <div className="overflow-x-auto custom-scrollbar">
            <div className="flex items-stretch min-w-max">

              {TABS.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`relative flex items-center gap-2 px-4 py-3 text-sm font-medium whitespace-nowrap transition-colors duration-150
                      ${isActive
                        ? "text-primary-600 dark:text-primary-400"
                        : "text-gray-500 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white"
                      }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{tab.label}</span>

                    {/* Active underline – absolute, sits flush at bottom of button */}
                    {isActive && (
                      <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-primary-600 dark:bg-primary-400 rounded-t-sm" />
                    )}
                  </button>
                );
              })}

              {/* Theme toggle – stays right of all tabs */}
              <div className="flex items-center px-3 ml-auto">
                <button
                  onClick={toggleTheme}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium
                    text-gray-500 dark:text-slate-400
                    hover:text-gray-900 dark:hover:text-white
                    hover:bg-gray-100 dark:hover:bg-servicenow-light
                    border border-gray-200 dark:border-servicenow-light
                    transition-all"
                >
                  {theme === "dark" ? (
                    <Sun className="w-3.5 h-3.5 text-yellow-400" />
                  ) : (
                    <Moon className="w-3.5 h-3.5" />
                  )}
                  <span className="hidden sm:inline">Theme</span>
                </button>
              </div>

            </div>
          </div>
        </div>

        {/* ── BODY ─────────────────────────────────────────────────── */}
        <div className="flex-1 bg-gradient-to-br from-slate-50 to-slate-100 dark:from-servicenow dark:via-servicenow dark:to-servicenow">
          <TabContent tab={currentTab} navigate={navigate} userRole={userRole} />
        </div>

      </div>
    </EngineerLayout>
  );
}
