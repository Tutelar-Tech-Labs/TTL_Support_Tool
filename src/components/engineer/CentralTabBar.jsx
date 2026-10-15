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

/* ────────────────────────────────────────────────────────────
   DATA – exactly what's in the handwritten notes, nothing extra
   ──────────────────────────────────────────────────────────── */
export const TABS = [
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
        action: "tickets",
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
        action: "feedback",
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
   TAB BAR – shared sticky top navigation used by Engineer Central
   and by level-2 pages reached from one of its tabs, so the bar
   stays visible one level deep. Deeper pages drop it for a plain
   back button instead.
   ──────────────────────────────────────────────────────────── */
export default function CentralTabBar({ activeTabId, onTabClick, theme, toggleTheme }) {
  return (
    <div className="sticky top-0 z-30 bg-white dark:bg-servicenow-dark border-b border-gray-200 dark:border-servicenow-light shadow-sm">
      {/* Outer wrapper clips the scroll so it never spills into the sidebar */}
      <div className="overflow-x-auto custom-scrollbar">
        <div className="flex items-stretch min-w-max">

          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTabId === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => onTabClick(tab.id)}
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
  );
}
