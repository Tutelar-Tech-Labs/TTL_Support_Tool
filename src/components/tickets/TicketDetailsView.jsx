import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import toast from 'react-hot-toast';
import { 
  ArrowLeft, Clock, AlertCircle, Paperclip, CheckCircle2, 
  Edit2, Save, ArrowRightCircle, Building, User, Plus, Minus, ExternalLink,
  StickyNote, CheckCircle, MessageSquare, Power, Trophy
} from "lucide-react";
import EngineerLayout from "../common/EngineerLayout";
import TicketSubtasks from "./TicketSubtasks";
import TicketAssociations from "./TicketAssociations";
import TimeInput from '../common/TimeInput';
import { getTimestamp, formatDuration } from "../../utils/time";
import { employeeAPI } from "../../modules/attendance/api/employee";

export default function TicketDetailsView() {
  const navigate = useNavigate();
  const { id } = useParams();

  // Dynamic API URL handling for local network access
  const API_URL = import.meta.env.VITE_API_URL || `http://${window.location.hostname}:5000`;

  const [isEditing, setIsEditing] = useState(false);
  const [showTransferDropdown, setShowTransferDropdown] = useState(false);
  const [showEscalateDropdown, setShowEscalateDropdown] = useState(false);
  const [loading, setLoading] = useState(true);
  const [selectedFile, setSelectedFile] = useState(null);
  const userRole = localStorage.getItem("userRole") || "engineer";
  const currentUserName = localStorage.getItem("userName");
  const currentUserId = localStorage.getItem("userId");
  const userEmail = localStorage.getItem("userEmail");

  const superAdminEmails = (import.meta.env.VITE_SUPER_ADMIN_EMAIL || '').split(',').map(email => email.trim());
  const isSuperAdminUser = userEmail && superAdminEmails.includes(userEmail);

  const [ticket, setTicket] = useState(null);
  const [newUpdate, setNewUpdate] = useState("");
  const [isRoughNotesEditing, setIsRoughNotesEditing] = useState(false);
  const [hasSharedAccess, setHasSharedAccess] = useState(false);
  const [feedbackFile, setFeedbackFile] = useState(null);
  const [feedbackPreviewUrl, setFeedbackPreviewUrl] = useState(null);
  const [isUploadingFeedback, setIsUploadingFeedback] = useState(false);

  // Add to Worklog Modal State
  const [showWorklogModal, setShowWorklogModal] = useState(false);
  const [worklogForm, setWorklogForm] = useState({
    fromTime: '09:00',
    toTime: '10:00',
    activity: '',
    date: new Date().toISOString().split('T')[0]
  });
  const [isSubmittingWorklog, setIsSubmittingWorklog] = useState(false);
  const [isPendingAssignment, setIsPendingAssignment] = useState(false);
  const [showResolveModal, setShowResolveModal] = useState(false);

  const [initialStatus, setInitialStatus] = useState("");
  const [openDuration, setOpenDuration] = useState("");
  const [customerPendingDuration, setCustomerPendingDuration] = useState("");

  const fetchTicketDetails = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_URL}/api/tickets/${id}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();

      if (response.ok) {
        const t = data.ticket;
        // Map DB fields to component state
        let timelineData = [];
        if (t.timeline) {
          timelineData = typeof t.timeline === 'string' ? JSON.parse(t.timeline) : t.timeline;
        } else {
          // Fallback for old tickets
          timelineData = [
            {
              date: t.open_date ? new Date(t.open_date).toLocaleString() : "",
              event: "Ticket created",
              user: "System",
              type: "create",
            }
          ];
        }

        setTicket({
          id: t.id,
          ticketNumber: t.ticket_number,
          severity: t.severity,
          status: t.status,
          type: t.ticket_type,
          technologyDomain: t.technology_domain,
          customerName: t.customer_name,
          customerId: t.customer_serial_no, // Using serial no as ID for now
          customerDbId: t.customer_id ?? null, // Real FK to customers.id, when present
          contactName: t.contact_name,
          phone: t.contact_phone,
          email: t.contact_email,
          assignedEngineer: t.assigned_engineer,
          engineerPhone: t.engineer_phone,
          engineerEmail: t.engineer_email,
          // Live phone/email from users table JOIN (always up-to-date)
          liveEngineerPhone: t.assigned_engineer_phone || null,
          liveEngineerEmail: t.assigned_engineer_email || null,
          escalatedEngineer: t.escalated_engineer || null,
          escalatedEngineerPhone: t.escalated_engineer_phone || null,
          escalatedEngineerEmail: t.escalated_engineer_email || null,
          issueSubject: t.issue_subject,
          issueDescription: t.issue_description,
          oemTacInvolved: t.oem_tac_involved,
          tacCaseNumber: t.tac_case_number,
          engineerRemarks: t.engineer_remarks || "No remarks yet",
          problemResolution: t.problem_resolution || "Pending resolution",
          roughNotes: t.rough_notes || "",
          referenceUrl: t.reference_url || "",
          openDate: t.open_date,
          closeDate: t.close_date,
          timeline: timelineData,
          attachments: data.attachments || [],
          subtasks: data.subtasks || [],
          createdByName: t.created_by_name
        });
        setInitialStatus(t.status);
      } else {
        console.error("Failed to fetch ticket");
      }
    } catch (error) {
      console.error("Error fetching ticket details:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTicketDetails();
  }, [id]);

  // Check shared access
  useEffect(() => {
    const checkSharedAccess = async () => {
      if (!currentUserId || !id) return;
      try {
        const response = await fetch(`${API_URL}/api/approvals/my/${currentUserId}`);
        if (response.ok) {
          const approvals = await response.json();
          // Check if current ticket ID exists in approvals with access=true (1)
          // Note: database might return 1/0 for boolean, or true/false
          const hasAccess = approvals.some(a =>
            String(a.ticket_id) === String(id) && (a.access === 1 || a.access === true)
          );
          setHasSharedAccess(hasAccess);
        }
      } catch (error) {
        console.error("Error checking shared access:", error);
      }
    };
    checkSharedAccess();
  }, [id, currentUserId]);

  // Timer Logic
  useEffect(() => {
    if (!ticket) return;

    const calculateTimers = () => {
      const now = new Date();



      // 1. Ticket Open Duration
      if (ticket.openDate) {
        const openTime = getTimestamp(ticket.openDate);
        if (openTime > 0) {
          let endTime = now.getTime();
          // If ticket is closed, prefer closeDate; fall back to timeline "Closed" event if available
          if (ticket.status === 'Closed') {
            if (ticket.closeDate) {
              const closeTime = getTimestamp(ticket.closeDate);
              if (closeTime > 0) {
                endTime = closeTime;
              }
            } else if (Array.isArray(ticket.timeline)) {
              const closedEvent = [...ticket.timeline]
                .reverse()
                .find(e => String(e.event || '').includes('Status changed to Closed'));
              if (closedEvent) {
                const closedTs = getTimestamp(closedEvent.date);
                if (closedTs > 0) endTime = closedTs;
              }
            }
          }

          let diff = endTime - openTime;
          // Handle case where openTime is in the future (e.g. server/client time mismatch)
          if (diff < 0) {
            // If the difference is small (e.g. < 1 min), treat as 0. 
            // If it's large, it might be a timezone issue. 
            // We'll clamp to 0 to avoid negative durations.
            diff = 0;
          }
          setOpenDuration(formatDuration(diff));
        }
      }

      // 2. Pending from Customer Duration
      let pendingTime = 0;
      let lastPendingStart = null;

      // Sort timeline by date
      const sortedTimeline = [...ticket.timeline].sort((a, b) => getTimestamp(a.date) - getTimestamp(b.date));

      sortedTimeline.forEach((entry) => {
        const entryTime = getTimestamp(entry.date);
        if (entryTime === 0) return;

        if (entry.event.includes("Pending Customer") || entry.event.includes("Pending from Customer")) {
          lastPendingStart = entryTime;
        } else if (lastPendingStart && entry.event.includes("Status changed to")) {
          // Status changed FROM Pending Customer to something else
          pendingTime += entryTime - lastPendingStart;
          lastPendingStart = null;
        }
      });

      // Finalize any pending segment robustly:
      // - If still pending, add until now
      // - If closed and we have closeDate, add until closeDate
      // - Otherwise, add until now as a safe fallback
      if (lastPendingStart) {
        let endTs = now.getTime();
        if (ticket.status === 'Closed' && ticket.closeDate) {
          const c = getTimestamp(ticket.closeDate);
          if (c > 0) endTs = c;
        }
        pendingTime += Math.max(0, endTs - lastPendingStart);
      }

      setCustomerPendingDuration(formatDuration(pendingTime));
    };

    const interval = setInterval(calculateTimers, 1000); // Update every second
    calculateTimers(); // Initial call

    return () => clearInterval(interval);
  }, [ticket]);



  const formatIST = (dateStr) => {
    if (!dateStr) return "";
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return String(dateStr);
    return d.toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: true
    });
  };

  const getSeverityColor = (severity) => {
    switch (severity) {
      case "Critical":
        return "bg-red-100 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-300 dark:border-red-800";
      case "High":
        return "bg-orange-100 text-orange-700 border-orange-200 dark:bg-orange-900/30 dark:text-orange-300 dark:border-orange-800";
      case "Medium":
        return "bg-yellow-100 text-yellow-700 border-yellow-200 dark:bg-yellow-900/30 dark:text-yellow-300 dark:border-yellow-800";
      case "Low":
        return "bg-green-100 text-green-700 border-green-200 dark:bg-green-900/30 dark:text-green-300 dark:border-green-800";
      default:
        return "bg-gray-100 text-gray-700 border-gray-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700";
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "Open":
        return "bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800";
      case "In Progress":
        return "bg-purple-100 text-purple-700 border-purple-200 dark:bg-purple-900/30 dark:text-purple-300 dark:border-purple-800";
      case "Pending Customer":
      case "Pending from Customer":
        return "bg-orange-100 text-orange-700 border-orange-200 dark:bg-orange-900/30 dark:text-orange-300 dark:border-orange-800";
      case "Pending TAC":
      case "Pending with Palo Alto TAC":
        return "bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-300 dark:border-amber-800";
      case "Closed":
        return "bg-gray-100 text-gray-700 border-gray-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700";
      default:
        return "bg-gray-100 text-gray-700 border-gray-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700";
    }
  };

  const handleSave = async () => {
    try {
      const now = new Date();
      const nowStr = now.toISOString();

      let eventMsg = "Ticket details updated";
      if (ticket.status !== initialStatus) {
        eventMsg = `Status changed to ${ticket.status}`;
      }
      if (selectedFile) {
        eventMsg += " (Attachment added)";
      }

      const timelineEntry = {
        date: nowStr,
        event: eventMsg,
        user: currentUserName,
        type: "update"
      };

      const updatedTimeline = [...ticket.timeline, timelineEntry];

      const formData = new FormData();
      formData.append('status', ticket.status);
      formData.append('severity', ticket.severity);
      formData.append('ticket_type', ticket.type);
      formData.append('technology_domain', ticket.technologyDomain);
      formData.append('issue_subject', ticket.issueSubject);
      formData.append('issue_description', ticket.issueDescription);
      formData.append('oem_tac_involved', ticket.oemTacInvolved);
      formData.append('tac_case_number', ticket.tacCaseNumber);
      formData.append('engineer_remarks', ticket.engineerRemarks);
      formData.append('problem_resolution', ticket.problemResolution);
      formData.append('rough_notes', ticket.roughNotes);
      formData.append('reference_url', ticket.referenceUrl);
      formData.append('timeline', JSON.stringify(updatedTimeline));

      // Ensure close_date is sent if status is Closed
      if (ticket.status === 'Closed') {
        const closeDateToSend = ticket.closeDate || nowStr;
        formData.append('close_date', closeDateToSend);
      }

      if (selectedFile) {
        formData.append('attachment', selectedFile);
      }

      // Exact logic from handleQuickResolve:
      // If closing, we want to ensure the frontend reflects the close time immediately and permanently.
      // Although the backend handles close_date, setting it here ensures consistency with the optimistic update approach.
      let finalTicketState = { ...ticket, timeline: updatedTimeline };
      if (ticket.status === 'Closed' && !ticket.closeDate) {
        finalTicketState.closeDate = nowStr;
      }

      const token = localStorage.getItem('token');
      const response = await fetch(`${API_URL}/api/tickets/${ticket.id}`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}` },
        body: formData
      });

      if (response.ok) {
        toast.success("Ticket updated successfully!");
        setIsEditing(false);
        setSelectedFile(null);

        // Update local state immediately like handleQuickResolve
        setTicket(finalTicketState);
        setInitialStatus(ticket.status);

        // DO NOT refresh from backend immediately to avoid flickering/timezone issues.
        // The local state is authoritative for the user who made the change.
        // await fetchTicketDetails();
      } else {
        toast.error("Failed to update ticket");
      }
    } catch (error) {
      console.error("Error updating ticket:", error);
      toast.error("Error updating ticket");
    }
  };

  const handleStatusChange = (newStatus) => {
    const now = new Date().toISOString();
    // Optimistically update status and closeDate
    setTicket((prev) => {
      const updated = {
        ...prev,
        status: newStatus
      };

      if (newStatus === 'Closed') {
        // If closing, set closeDate if not already set
        if (!updated.closeDate) {
          updated.closeDate = now;
        }
      } else {
        // If re-opening (not Closed), clear closeDate
        updated.closeDate = null;
      }
      return updated;
    });
  };

  // Auto-refresh logic for shared tickets
  useEffect(() => {
    if (isEditing || isPendingAssignment || isRoughNotesEditing) return; // Don't refresh while editing, assigning, or editing rough notes

    const pollInterval = setInterval(() => {
      fetchTicketDetails();
    }, 5000); // Poll every 5 seconds

    return () => clearInterval(pollInterval);
  }, [id, isEditing, isPendingAssignment, isRoughNotesEditing]); // Re-create interval if id, isEditing, isPendingAssignment, or isRoughNotesEditing changes

  const handleQuickResolve = async () => {
    if (!window.confirm("Are you sure you want to mark this ticket as resolved?")) return;

    const now = new Date().toISOString();

    const updatedTicket = {
      ...ticket,
      status: "Closed",
      closeDate: now,
      timeline: [
        ...ticket.timeline,
        {
          date: now,
          event: "Status changed to Closed",
          user: currentUserName,
          type: "update",
        },
      ],
    };

    setTicket(updatedTicket);

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_URL}/api/tickets/${ticket.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({
          status: "Closed",
          severity: ticket.severity,
          issue_subject: ticket.issueSubject,
          issue_description: ticket.issueDescription,
          engineer_remarks: ticket.engineerRemarks,
          problem_resolution: ticket.problemResolution,
          rough_notes: ticket.roughNotes,
          reference_url: ticket.referenceUrl,
          ticket_type: ticket.type,
          technology_domain: ticket.technologyDomain,
          close_date: now,
          timeline: updatedTicket.timeline,
          oem_tac_involved: ticket.oemTacInvolved,
          tac_case_number: ticket.tacCaseNumber
        })
      });

      if (response.ok) {
        toast.success("Ticket marked as resolved! ✅");
      } else {
        toast.error("Failed to update ticket status");
      }
    } catch (error) {
      console.error("Error updating ticket:", error);
      toast.error("Error updating ticket");
    }
  };

  const handleDeleteTicket = async () => {
    if (!window.confirm("Are you sure you want to delete this ticket? This action cannot be undone.")) {
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_URL}/api/tickets/${ticket.id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        toast.success("Ticket deleted successfully!");
        navigate(userRole === 'admin' ? "/admin/dashboard" : "/engineer/dashboard");
      } else {
        const data = await response.json();
        toast.error(data.message || "Failed to delete ticket");
      }
    } catch (error) {
      console.error("Error deleting ticket:", error);
      toast.error("Error deleting ticket");
    }
  };

  const handleAddUpdate = async (isResolution = false) => {
    if (!newUpdate.trim()) {
      if (isResolution) toast.error("Please provide a resolution comment first.");
      return;
    }

    const now = new Date().toISOString();

    const updateEntry = {
      date: now,
      event: isResolution ? "Resolution Provided" : "Comment added",
      user: currentUserName,
      type: "update",
      meta: { 
        text: newUpdate,
        isClosing: isResolution // Keeping name for compatibility in timeline rendering
      }
    };

    const updatedTimeline = [...ticket.timeline, updateEntry];

    // Optimistically update
    setTicket(prev => ({ 
      ...prev, 
      timeline: updatedTimeline
    }));
    setNewUpdate("");

    try {
      // Call update API
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_URL}/api/tickets/${ticket.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({
          status: ticket.status,
          severity: ticket.severity,
          issue_subject: ticket.issueSubject,
          issue_description: ticket.issueDescription,
          engineer_remarks: ticket.engineerRemarks,
          problem_resolution: ticket.problemResolution,
          rough_notes: ticket.roughNotes,
          reference_url: ticket.referenceUrl,
          ticket_type: ticket.type,
          technology_domain: ticket.technologyDomain,
          timeline: updatedTimeline,
          oem_tac_involved: ticket.oemTacInvolved,
          tac_case_number: ticket.tacCaseNumber
        })
      });

      if (!response.ok) {
        toast.error("Failed to save update");
      } else {
        if (isResolution) {
           toast.success("Resolution marked! You can now close the ticket from the sidebar.");
        }
      }
    } catch (e) {
      console.error("Error saving update:", e);
      toast.error("Error saving update");
    }
  };

  const handlePendingTACStatus = async (targetStatus) => {
    const now = new Date().toISOString();
    const eventMsg = targetStatus === 'Pending TAC' || targetStatus === 'Pending with Palo Alto TAC'
      ? 'Status changed to Pending TAC'
      : targetStatus === 'Pending Customer' || targetStatus === 'Pending from Customer'
      ? 'Status changed to Pending Customer'
      : 'Status changed to Open';

    const newTimeline = [
      ...ticket.timeline,
      {
        date: now,
        event: eventMsg,
        user: currentUserName,
        type: 'update'
      }
    ];

    // Optimistic update
    setTicket(prev => ({ ...prev, status: targetStatus, timeline: newTimeline }));
    setInitialStatus(targetStatus);

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_URL}/api/tickets/${ticket.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({
          status: targetStatus,
          severity: ticket.severity,
          issue_subject: ticket.issueSubject,
          issue_description: ticket.issueDescription,
          engineer_remarks: ticket.engineerRemarks,
          problem_resolution: ticket.problemResolution,
          rough_notes: ticket.roughNotes,
          reference_url: ticket.referenceUrl,
          ticket_type: ticket.type,
          technology_domain: ticket.technologyDomain,
          oem_tac_involved: ticket.oemTacInvolved,
          tac_case_number: ticket.tacCaseNumber,
          timeline: newTimeline
        })
      });

      if (response.ok) {
        toast.success(
          targetStatus === 'Pending TAC' || targetStatus === 'Pending with Palo Alto TAC'
            ? 'Status set to Pending TAC'
            : targetStatus === 'Pending Customer' || targetStatus === 'Pending from Customer'
            ? 'Status set to Pending Customer'
            : 'Ticket re-opened successfully'
        );
      } else {
        toast.error('Failed to update ticket status');
        // Rollback
        fetchTicketDetails();
      }
    } catch (e) {
      console.error('Error updating status:', e);
      toast.error('Error updating ticket status');
      fetchTicketDetails();
    }
  };

  const handleCloseTicket = async () => {
    const now = new Date().toISOString();
    
    // First, check if there's any resolution in timeline (Optional but recommended)
    const hasResolution = ticket.timeline?.some(e => e.meta?.isClosing === true);
    if (!hasResolution) {
      // We'll allow closing anyway, but maybe show a warning?
      // For now, just follow the user's explicit instructions.
    }

    // Optimistically update
    setTicket(prev => ({ 
      ...prev, 
      status: 'Closed',
      closeDate: now
    }));

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_URL}/api/tickets/${ticket.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({
          status: 'Closed',
          close_date: now,
          severity: ticket.severity,
          issue_subject: ticket.issueSubject,
          issue_description: ticket.issueDescription,
          engineer_remarks: ticket.engineerRemarks,
          problem_resolution: ticket.problemResolution,
          rough_notes: ticket.roughNotes,
          reference_url: ticket.referenceUrl,
          ticket_type: ticket.type,
          technology_domain: ticket.technologyDomain,
          timeline: ticket.timeline
        })
      });

      if (response.ok) {
        toast.success("Ticket closed successfully! ✅");
        setSelectedFile(null);
      } else {
        toast.error("Failed to close ticket");
      }
    } catch (e) {
      console.error("Error closing ticket:", e);
      toast.error("Error closing ticket");
    }
  };

  const handleOpenWorklogModal = () => {
    setWorklogForm(prev => ({
      ...prev,
      activity: `Working on Ticket: ${ticket.ticketNumber || ticket.id} - ${ticket.issueSubject}`,
      date: new Date().toISOString().split('T')[0]
    }));
    setShowWorklogModal(true);
  };

  const handleWorklogSubmit = async (e) => {
    e.preventDefault();
    setIsSubmittingWorklog(true);
    try {
      // Calculate duration in minutes
      const [h1, m1] = worklogForm.fromTime.split(':').map(Number);
      const [h2, m2] = worklogForm.toTime.split(':').map(Number);
      const start = h1 * 60 + m1;
      const end = h2 * 60 + m2;
      const duration = end - start;

      if (duration <= 0) {
        toast.error('End time must be after start time');
        return;
      }

      await employeeAPI.createWorklog({
        ...worklogForm,
        durationMinutes: duration
      });

      toast.success('Worklog added successfully!');
      setShowWorklogModal(false);
    } catch (err) {
      console.error(err);
      toast.error('Failed to add worklog');
    } finally {
      setIsSubmittingWorklog(false);
    }
  };

  const handleSaveRoughNotes = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_URL}/api/tickets/${ticket.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({
          status: ticket.status,
          severity: ticket.severity,
          issue_subject: ticket.issueSubject,
          issue_description: ticket.issueDescription,
          engineer_remarks: ticket.engineerRemarks,
          problem_resolution: ticket.problemResolution,
          rough_notes: ticket.roughNotes,
          reference_url: ticket.referenceUrl,
          oem_tac_involved: ticket.oemTacInvolved,
          tac_case_number: ticket.tacCaseNumber
        })
      });

      if (response.ok) {
        setIsRoughNotesEditing(false);
        toast.success("Rough notes saved as draft");
      } else {
        toast.error("Failed to save rough notes");
      }
    } catch (error) {
      console.error("Error saving rough notes:", error);
      toast.error("Error saving rough notes");
    }
  };

  const [engineers, setEngineers] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(true);
  useEffect(() => {
    const fetchEngineers = async () => {
      try {
        setUsersLoading(true);
        const res = await fetch(`${API_URL}/api/auth/users`);
        const users = await res.json();
        const allUsersList = Array.isArray(users) ? users : [];
        setAllUsers(allUsersList);
        const engs = allUsersList.filter(u => {
          const role = (u.role || '').toLowerCase();
          return role === 'engineer' || role === 'admin';
        });
        setEngineers(engs);
      } catch (e) {
        console.error("Failed to load engineers:", e);
      } finally {
        setUsersLoading(false);
      }
    };
    fetchEngineers();
  }, []);
  const availableEngineers = (engineers || []).map(e => e.name);

  const handleShare = async (engineer) => {
    try {
      const target = engineers.find(e => e.name === engineer);
      if (!target) {
        toast.error("Engineer not found");
        return;
      }
      const response = await fetch(`${API_URL}/api/approvals/grant`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ticketId: ticket.id, requesterId: target.id })
      });

      if (response.ok) {
        setTicket((prev) => ({
          ...prev,
          timeline: [
            ...prev.timeline,
            {
              date: new Date().toLocaleString("en-US", {
                year: "numeric",
                month: "2-digit",
                day: "2-digit",
                hour: "2-digit",
                minute: "2-digit",
                hour12: true,
              }),
              event: `Shared with ${engineer}`,
              user: currentUserName,
              type: "assign",
            },
          ],
        }));
        setShowTransferDropdown(false);
        toast.success(`Access shared with ${engineer}`);
      } else {
        const data = await response.json();
        toast.error(data.message || "Failed to share access");
      }
    } catch (error) {
      console.error("Error sharing access:", error);
      toast.error("Error sharing access");
    }
  };

  const handleEscalate = async (engineer) => {
    try {
      const token = localStorage.getItem('token');
      const resp = await fetch(`${API_URL}/api/tickets/${ticket.id}/escalate`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ escalated_engineer: engineer, userName: currentUserName })
      });

      if (resp.ok) {
        toast.success(`Escalated to ${engineer}`);
        setShowEscalateDropdown(false);
        await fetchTicketDetails();
      } else {
        const data = await resp.json().catch(() => ({}));
        toast.error(data.message || "Failed to escalate ticket");
      }
    } catch (e) {
      console.error("Error escalating ticket:", e);
      toast.error("Error escalating ticket");
    }
  };

  const handleRemoveEscalation = async () => {
    try {
      const token = localStorage.getItem('token');
      const resp = await fetch(`${API_URL}/api/tickets/${ticket.id}/escalate`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ escalated_engineer: null, userName: currentUserName })
      });

      if (resp.ok) {
        toast.success("Escalation removed");
        await fetchTicketDetails();
      } else {
        const data = await resp.json().catch(() => ({}));
        toast.error(data.message || "Failed to remove escalation");
      }
    } catch (e) {
      console.error("Error removing escalation:", e);
      toast.error("Error removing escalation");
    }
  };

  const handleAssignEngineer = async () => {
    if (!ticket) {
      toast.error("No ticket loaded");
      return;
    }

    if (!ticket.assignedEngineer) {
      toast.error("Please select an engineer");
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const resp = await fetch(`${API_URL}/api/tickets/${ticket.id}/transfer`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({
          assigned_engineer: ticket.assignedEngineer,
          userName: currentUserName
        })
      });

      if (resp.ok) {
        toast.success("Assigned engineer updated");
        setIsPendingAssignment(false);
        await fetchTicketDetails();
      } else {
        const data = await resp.json().catch(() => ({}));
        toast.error(data.message || "Failed to assign");
      }
    } catch (e) {
      console.error("Error assigning engineer:", e);
      toast.error("Error assigning engineer");
    }
  };

  if (loading || usersLoading) {
    return <div className="p-8 text-center">Loading ticket details...</div>;
  }

  if (!ticket) {
    return <div className="p-8 text-center text-red-600">Ticket not found</div>;
  }

  const isOwnerOrEscalated = ticket.assignedEngineer === currentUserName || ticket.escalatedEngineer === currentUserName;
  const canEdit = userRole === "admin" || (userRole === "engineer" && isOwnerOrEscalated) || hasSharedAccess;
  const canShare = userRole === "admin" || (userRole === "engineer" && isOwnerOrEscalated);

  // Priority: currentEngineer (allUsers) > ticket live field (guaranteed correct by backend)
  const currentEngineer = allUsers.find(e => e.name === ticket.assignedEngineer) || engineers.find(e => e.name === ticket.assignedEngineer);
  const engineerDisplayEmail = currentEngineer?.email || ticket.liveEngineerEmail || "N/A";
  const engineerDisplayPhone = currentEngineer?.phone || ticket.liveEngineerPhone || "";


  return (
    <EngineerLayout>
      <div className="p-8 w-full" onClick={() => { setShowTransferDropdown(false); setShowEscalateDropdown(false); }}>
        <button
          onClick={() => navigate(userRole === 'admin' ? "/admin/dashboard" : "/engineer/dashboard")}
          className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-4 dark:text-slate-400 dark:hover:text-slate-200"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Dashboard
        </button>

        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">{ticket.ticketNumber || ticket.id}</h1>
            <p className="text-gray-600 mt-2 dark:text-slate-400">{ticket.issueSubject}</p>
            {ticket.createdByName && (
              <p className="mt-1 text-xs inline-flex items-center px-2 py-1 rounded-full border bg-gray-50 text-gray-600 border-gray-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700">
                Created by: {ticket.createdByName}
              </p>
            )}
          </div>
          {canEdit && (
            <div className="flex gap-3">
              {canShare && (
                <div className="relative">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowTransferDropdown(!showTransferDropdown);
                    }}
                    className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-servicenow-dark text-gray-700 dark:text-slate-300 border border-gray-300 dark:border-slate-600 rounded-lg hover:bg-gray-50 dark:hover:bg-servicenow"
                  >
                    <ArrowRightCircle className="w-4 h-4" />
                    Share
                  </button>

                  {showTransferDropdown && (
                    <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-servicenow-light rounded-lg shadow-lg border border-gray-100 dark:border-servicenow-dark z-10 py-1">
                      {availableEngineers.map((engineer) => (
                        <button
                          key={engineer}
                          onClick={() => handleShare(engineer)}
                          className="w-full text-left px-4 py-2 text-sm text-gray-700 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-servicenow-dark"
                        >
                          {engineer}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {canShare && (
                <div className="relative">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowEscalateDropdown(!showEscalateDropdown);
                    }}
                    className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-servicenow-dark text-gray-700 dark:text-slate-300 border border-gray-300 dark:border-slate-600 rounded-lg hover:bg-gray-50 dark:hover:bg-servicenow"
                  >
                    <ArrowRightCircle className="w-4 h-4" />
                    Escalate
                  </button>

                  {showEscalateDropdown && (
                    <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-servicenow-light rounded-lg shadow-lg border border-gray-100 dark:border-servicenow-dark z-10 py-1">
                      {ticket.escalatedEngineer && (
                        <button
                          onClick={() => { handleRemoveEscalation(); setShowEscalateDropdown(false); }}
                          className="w-full text-left px-4 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-gray-50 dark:hover:bg-servicenow-dark border-b border-gray-100 dark:border-servicenow-dark"
                        >
                          Remove escalation ({ticket.escalatedEngineer})
                        </button>
                      )}
                      {availableEngineers.filter(n => n !== ticket.assignedEngineer && n !== ticket.escalatedEngineer).map((engineer) => (
                        <button
                          key={engineer}
                          onClick={() => handleEscalate(engineer)}
                          className="w-full text-left px-4 py-2 text-sm text-gray-700 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-servicenow-dark"
                        >
                          {engineer}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {!isEditing ? (
                <>
                  <button
                    onClick={() => setIsEditing(true)}
                    className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-servicenow-dark text-gray-700 dark:text-slate-300 border border-gray-300 dark:border-slate-600 rounded-lg hover:bg-gray-50 dark:hover:bg-servicenow"
                  >
                    <Edit2 className="w-4 h-4" />
                    Edit
                  </button>
                  {isSuperAdminUser && (
                    <button
                      onClick={handleDeleteTicket}
                      className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
                    >
                      Delete
                    </button>
                  )}
                </>
              ) : (
                <button
                  onClick={handleSave}
                  className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 dark:bg-primary-500 dark:hover:bg-primary-600"
                >
                  <Save className="w-4 h-4" />
                  Save Changes
                </button>
              )}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            {/* Timers */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-blue-50 dark:bg-blue-900/10 border border-blue-200 dark:border-blue-800 p-4 rounded-lg flex items-center gap-3">
                <Clock className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                <div>
                  <p className="text-sm text-blue-800 dark:text-blue-200 font-medium">Ticket Open Duration</p>
                  <p className="text-xl font-bold text-blue-900 dark:text-blue-100">{openDuration}</p>
                </div>
              </div>

              <div className="bg-orange-50 dark:bg-orange-900/10 border border-orange-200 dark:border-orange-800 p-4 rounded-lg flex items-center gap-3">
                <Clock className="w-6 h-6 text-orange-600 dark:text-orange-400" />
                <div>
                  <p className="text-sm text-orange-800 dark:text-orange-200 font-medium">Pending Customer</p>
                  <p className="text-xl font-bold text-orange-900 dark:text-orange-100">{customerPendingDuration}</p>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-servicenow-light rounded-xl shadow-sm border border-gray-200 dark:border-servicenow-dark p-6">
              <div className="flex flex-wrap items-center gap-6 mb-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                    Status
                  </label>
                  {isEditing ? (
                    <select
                      value={ticket.status}
                      onChange={(e) => handleStatusChange(e.target.value)}
                      className="input"
                    >
                      <option value="Open">Open</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Pending Customer">Pending Customer</option>
                      <option value="Pending TAC">Pending TAC</option>
                      <option value="Closed">Closed</option>
                    </select>
                  ) : (
                    <span
                      className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium border ${getStatusColor(
                        ticket.status
                      )}`}
                    >
                      {ticket.status}
                    </span>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                    Severity
                  </label>
                  {isEditing ? (
                    <select
                      value={ticket.severity}
                      onChange={(e) => setTicket({ ...ticket, severity: e.target.value })}
                      className="input"
                    >
                      <option value="Critical">Critical</option>
                      <option value="High">High</option>
                      <option value="Medium">Medium</option>
                      <option value="Low">Low</option>
                    </select>
                  ) : (
                    <span
                      className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium border ${getSeverityColor(
                        ticket.severity
                      )}`}
                    >
                      {ticket.severity}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-slate-400">
                  <Clock className="w-4 h-4 text-gray-400 dark:text-slate-500" />
                  <span>Opened</span>
                  <span className="font-medium text-gray-900 dark:text-white">
                    {formatIST(ticket.openDate)}
                  </span>
                </div>
              </div>

              <div className="border-t border-gray-200 dark:border-slate-700 pt-4 mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <p className="text-xs font-medium text-gray-500 dark:text-slate-400 uppercase tracking-wide">
                    Ticket Type
                  </p>
                  {isEditing ? (
                    <select
                      value={ticket.type}
                      onChange={(e) => setTicket({ ...ticket, type: e.target.value })}
                      className="input mt-1"
                    >
                      <option value="Incident">Incident</option>
                      <option value="Service Request">Service Request</option>
                      <option value="Feature Implementation">Feature Implementation</option>
                      <option value="UAT">UAT</option>
                      <option value="Testing">Testing</option>
                      <option value="BCP">BCP</option>
                      <option value="Upgrade">Upgrade</option>
                      <option value="Internal">Internal</option>
                    </select>
                  ) : (
                    <p className="mt-1 text-sm font-semibold text-gray-900 dark:text-white">
                      {ticket.type}
                    </p>
                  )}
                </div>
                <div>
                  <p className="text-xs font-medium text-gray-500 dark:text-slate-400 uppercase tracking-wide">
                    Technology Domain
                  </p>
                  {isEditing ? (
                    <select
                      value={ticket.technologyDomain}
                      onChange={(e) => setTicket({ ...ticket, technologyDomain: e.target.value })}
                      className="input mt-1"
                    >
                      <optgroup label="Network Security">
                        <option value="NGFW">NGFW</option>
                        <option value="SASE">SASE</option>
                        <option value="CASB">CASB</option>
                        <option value="PRISMA ACCESS">PRISMA ACCESS</option>
                        <option value="PRISMA BROWSER">PRISMA BROWSER</option>
                      </optgroup>
                      <optgroup label="SOC">
                        <option value="EDR">EDR</option>
                        <option value="XDR">XDR</option>
                        <option value="SIEM">SIEM</option>
                        <option value="SOAR">SOAR</option>
                        <option value="ASM">ASM</option>
                        <option value="TIM">TIM</option>
                      </optgroup>
                      <optgroup label="Cloud Security">
                        <option value="CSPM">CSPM</option>
                        <option value="CWP">CWP</option>
                        <option value="CIEM">CIEM</option>
                        <option value="IAC">IAC</option>
                      </optgroup>
                    </select>
                  ) : (
                    <p className="mt-1 text-sm font-semibold text-gray-900 dark:text-white">
                      {ticket.technologyDomain}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Issue Details */}
            <div className="bg-white dark:bg-servicenow-light rounded-xl shadow-sm border border-gray-200 dark:border-servicenow-dark p-6">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                <AlertCircle className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                Issue Details
              </h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">Subject</label>
                  <p className="text-gray-900 dark:text-white">{ticket.issueSubject}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">Description</label>
                  <p className="text-gray-900 dark:text-white">{ticket.issueDescription}</p>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1">OEM/TAC Involved</label>
                    {isEditing ? (
                      <select
                        value={ticket.oemTacInvolved}
                        onChange={(e) => setTicket({ ...ticket, oemTacInvolved: e.target.value })}
                        className="input"
                      >
                        <option value="No">No</option>
                        <option value="Yes">Yes</option>
                      </select>
                    ) : (
                      <p className="text-gray-900 dark:text-white">{ticket.oemTacInvolved}</p>
                    )}
                  </div>
                  {ticket.oemTacInvolved === 'Yes' && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1">TAC Case Number</label>
                      {isEditing ? (
                        <input
                          type="text"
                          value={ticket.tacCaseNumber}
                          onChange={(e) => setTicket({ ...ticket, tacCaseNumber: e.target.value })}
                          className="input"
                          placeholder="TAC case reference (if any)"
                        />
                      ) : (
                        <p className="text-gray-900 dark:text-white font-mono">{ticket.tacCaseNumber}</p>
                      )}
                    </div>
                  )}
                </div>
                
                {/* Reference URLs */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">Reference URL(s)</label>
                  {isEditing ? (
                    <div className="space-y-2">
                      {(ticket.referenceUrl ? ticket.referenceUrl.split(' | ') : [""]).map((url, idx, arr) => (
                        <div key={idx} className="flex gap-2">
                          <input
                            type="url"
                            className="input flex-1"
                            value={url}
                            onChange={(e) => {
                              const next = [...arr];
                              next[idx] = e.target.value;
                              setTicket({ ...ticket, referenceUrl: next.join(' | ') });
                            }}
                            placeholder="https://example.com/reference"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const next = [...arr];
                              next.splice(idx, 1);
                              setTicket({ ...ticket, referenceUrl: (next.length ? next : [""]).join(' | ') });
                            }}
                            className="inline-flex items-center justify-center w-8 h-8 rounded-md border border-red-300 text-red-600 hover:bg-red-50 dark:border-red-800 dark:text-red-300 dark:hover:bg-red-900/20"
                          >
                            <Minus className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const next = [...arr];
                              next.splice(idx + 1, 0, "");
                              setTicket({ ...ticket, referenceUrl: next.join(' | ') });
                            }}
                            className="inline-flex items-center justify-center w-8 h-8 rounded-md border border-primary-300 text-primary-700 hover:bg-primary-50 dark:border-primary-800 dark:text-primary-300 dark:hover:bg-primary-900/20"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {ticket.referenceUrl ? (
                        ticket.referenceUrl.split(' | ').filter(Boolean).map((url, idx) => (
                          <a
                            key={idx}
                            href={url.startsWith('http') ? url : `https://${url}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-1 bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-300 rounded-full text-xs font-medium border border-primary-100 dark:border-primary-800 hover:bg-primary-100 dark:hover:bg-primary-900/40 transition-colors"
                          >
                            <ExternalLink className="w-3 h-3" />
                            {url.length > 30 ? url.substring(0, 30) + "..." : url}
                          </a>
                        ))
                      ) : (
                        <p className="text-sm text-gray-500 dark:text-slate-500 italic">No reference URLs provided</p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Attachments Section */}
            <div className="bg-white dark:bg-servicenow-light rounded-xl shadow-sm border border-gray-200 dark:border-servicenow-dark p-6">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                <Paperclip className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                Attachments
              </h2>
              <div className="space-y-4">
                {ticket.attachments && ticket.attachments.length > 0 ? (
                  <div className="space-y-2">
                    {ticket.attachments.map((file, index) => (
                      <div key={index} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-slate-800 rounded-lg border border-gray-200 dark:border-slate-700">
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-primary-100 dark:bg-primary-900/30 rounded text-primary-600 dark:text-primary-400">
                            <Paperclip className="w-4 h-4" />
                          </div>
                          <div>
                            <p className="text-sm font-medium text-gray-900 dark:text-white truncate max-w-[200px]">
                              {file.file_name}
                            </p>
                            <p className="text-xs text-gray-500 dark:text-slate-400">
                              {(file.file_size / 1024).toFixed(1)} KB
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <a
                            href={file.file_path}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-sm font-medium text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300"
                          >
                            View
                          </a>
                          {canEdit && (
                            <button
                              onClick={async () => {
                                if (!window.confirm("Delete this attachment?")) return;
                                try {
                                  const token = localStorage.getItem('token');
                                  const resp = await fetch(`${API_URL}/api/tickets/${ticket.id}/attachments/${file.id}`, {
                                    method: 'DELETE',
                                    headers: { 'Authorization': `Bearer ${token}` }
                                  });
                                  if (resp.ok) {
                                    setTicket(prev => ({
                                      ...prev,
                                      attachments: prev.attachments.filter(a => a.id !== file.id)
                                    }));
                                    toast.success("Attachment deleted");
                                  } else {
                                    const data = await resp.json().catch(() => ({}));
                                    toast.error(data.message || "Failed to delete attachment");
                                  }
                                } catch (e) {
                                  console.error("Delete attachment error:", e);
                                  toast.error("Error deleting attachment");
                                }
                              }}
                              className="text-sm text-red-600 hover:text-red-700"
                            >
                              Delete
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-gray-500 dark:text-slate-400 italic">No attachments</p>
                )}

                {isEditing && (
                  <div className="mt-4 pt-4 border-t border-gray-100 dark:border-slate-700">
                    <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                      Add New Attachment
                    </label>
                    <input
                      type="file"
                      onChange={(e) => setSelectedFile(e.target.files[0])}
                      className="block w-full text-sm text-gray-500 dark:text-slate-400
                      file:mr-4 file:py-2 file:px-4
                      file:rounded-full file:border-0
                      file:text-sm file:font-semibold
                      file:bg-primary-50 file:text-primary-700
                      hover:file:bg-primary-100
                      dark:file:bg-primary-900/30 dark:file:text-primary-300
                    "
                    />
                    {selectedFile && (
                      <p className="mt-2 text-xs text-green-600 dark:text-green-400">
                        Selected: {selectedFile.name}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Sub-tasks Section */}
            <TicketSubtasks
              ticketId={ticket.id}
              subtasks={ticket.subtasks}
              setSubtasks={(updater) =>
                setTicket((prev) => ({
                  ...prev,
                  subtasks: typeof updater === "function" ? updater(prev.subtasks) : updater,
                }))
              }
              canEdit={canEdit}
              apiUrl={API_URL}
            />

            {/* Associations Section */}
            <TicketAssociations
              ticketId={ticket.id}
              customerId={ticket.customerDbId}
              canEdit={canEdit}
              apiUrl={API_URL}
            />

            {ticket.status === 'Closed' && (
              <div className="bg-white dark:bg-servicenow-light rounded-xl shadow-sm border border-gray-200 dark:border-servicenow-dark p-6">
                <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                  <Paperclip className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                  Customer Feedback Proof
                </h2>
                <div className="space-y-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">Attach Proof (PDF/Image)</label>
                    <input
                      type="file"
                      accept="image/*,application/pdf"
                      onChange={(e) => {
                        const f = e.target.files[0];
                        setFeedbackFile(f || null);
                        if (feedbackPreviewUrl) {
                          try { URL.revokeObjectURL(feedbackPreviewUrl); } catch (_) { }
                        }
                        setFeedbackPreviewUrl(f ? URL.createObjectURL(f) : null);
                      }}
                      className="block w-full text-sm text-gray-500 dark:text-slate-400
                    file:mr-4 file:py-2 file:px-4
                    file:rounded-full file:border-0
                    file:text-sm file:font-semibold
                    file:bg-primary-50 file:text-primary-700
                    hover:file:bg-primary-100
                    dark:file:bg-primary-900/30 dark:file:text-primary-300
                  "
                    />
                  </div>
                  {feedbackFile && feedbackPreviewUrl && (
                    <div className="mt-2">
                      <p className="text-xs text-gray-500 dark:text-slate-400 mb-2">Preview</p>
                      {feedbackFile.type?.startsWith('image/') ? (
                        <img src={feedbackPreviewUrl} alt="Feedback Preview" className="max-h-64 rounded border" />
                      ) : feedbackFile.type === 'application/pdf' ? (
                        <embed src={feedbackPreviewUrl} type="application/pdf" className="w-full h-64 border rounded" />
                      ) : (
                        <p className="text-xs text-gray-500 dark:text-slate-400">Preview not available for this file type.</p>
                      )}
                    </div>
                  )}
                  <div className="flex justify-end">
                    <button
                      onClick={async () => {
                        if (!feedbackFile) {
                          toast.error('Please choose a file first');
                          return;
                        }
                        try {
                          setIsUploadingFeedback(true);
                          const nowStr = new Date().toISOString();
                          const timelineEntry = {
                            date: nowStr,
                            event: "Feedback proof attached",
                            user: currentUserName,
                            type: "update"
                          };
                          const updatedTimeline = [...ticket.timeline, timelineEntry];
                          const fd = new FormData();
                          fd.append('status', ticket.status);
                          fd.append('severity', ticket.severity);
                          fd.append('issue_subject', ticket.issueSubject);
                          fd.append('issue_description', ticket.issueDescription);
                          fd.append('engineer_remarks', ticket.engineerRemarks);
                          fd.append('problem_resolution', ticket.problemResolution);
                          fd.append('rough_notes', ticket.roughNotes);
                          fd.append('timeline', JSON.stringify(updatedTimeline));
                          fd.append('attachment', feedbackFile);
                          const token = localStorage.getItem('token');
                          const resp = await fetch(`${API_URL}/api/tickets/${ticket.id}`, {
                            method: 'PUT',
                            headers: { 'Authorization': `Bearer ${token}` },
                            body: fd
                          });
                          if (resp.ok) {
                            toast.success('Proof uploaded');
                            setFeedbackFile(null);
                            if (feedbackPreviewUrl) {
                              try { URL.revokeObjectURL(feedbackPreviewUrl); } catch (_) { }
                              setFeedbackPreviewUrl(null);
                            }
                            await fetchTicketDetails();
                          } else {
                            const data = await resp.json().catch(() => ({}));
                            toast.error(data.message || 'Failed to upload');
                          }
                        } catch (e) {
                          console.error(e);
                          toast.error('Error uploading proof');
                        } finally {
                          setIsUploadingFeedback(false);
                        }
                      }}
                      disabled={isUploadingFeedback || !feedbackFile}
                      className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50"
                    >
                      {isUploadingFeedback ? 'Uploading...' : 'Upload Proof'}
                    </button>
                  </div>
                </div>
              </div>
            )}

            <div className="bg-white dark:bg-servicenow-light rounded-xl shadow-sm border border-gray-200 dark:border-servicenow-dark p-6 space-y-4">
              <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 font-semibold">
                <CheckCircle2 className="w-5 h-5" />
                <span>Resolution</span>
              </div>
              <div>
                <p className="text-xs font-medium text-gray-500 dark:text-slate-400 uppercase tracking-wide">
                  Engineer Remarks
                </p>
                {isEditing ? (
                  <textarea
                    value={ticket.engineerRemarks}
                    onChange={(e) => setTicket({ ...ticket, engineerRemarks: e.target.value })}
                    rows={3}
                    className="input resize-none text-sm mt-1"
                    placeholder="Add remarks..."
                  />
                ) : (
                  <p className="mt-1 text-sm text-gray-700 dark:text-slate-300">
                    {ticket.engineerRemarks}
                  </p>
                )}
              </div>
              <div>
                <p className="text-xs font-medium text-gray-500 dark:text-slate-400 uppercase tracking-wide">
                  Problem Resolution
                </p>
                {isEditing ? (
                  <textarea
                    value={ticket.problemResolution}
                    onChange={(e) => setTicket({ ...ticket, problemResolution: e.target.value })}
                    rows={3}
                    className="input resize-none text-sm mt-1"
                    placeholder="Describe resolution..."
                  />
                ) : (
                  <p className="mt-1 text-sm text-gray-700 dark:text-slate-300">
                    {ticket.problemResolution}
                  </p>
                )}
              </div>
            </div>

            {/* Updates & Comments */}
            <div className="bg-white dark:bg-servicenow-light rounded-xl shadow-sm border border-gray-200 dark:border-servicenow-dark p-6">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                <Edit2 className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                Updates & Comments
              </h2>
              <div className="space-y-4">
                {ticket.status !== 'Closed' ? (
                  <>
                    <textarea
                      value={newUpdate}
                      onChange={(e) => setNewUpdate(e.target.value)}
                      placeholder="Add a new update or comment..."
                      rows={3}
                      className="input resize-none"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        onClick={() => handleAddUpdate(false)}
                        disabled={!newUpdate.trim()}
                        className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 dark:bg-primary-500 dark:hover:bg-primary-600 disabled:opacity-50 disabled:cursor-not-allowed font-medium transition-colors"
                      >
                        Post Update
                      </button>
                      <button
                        onClick={() => handleAddUpdate(true)}
                        disabled={!newUpdate.trim()}
                        className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium transition-colors"
                      >
                        <CheckCircle className="w-4 h-4" />
                        Mark as Resolution
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="bg-emerald-50/50 dark:bg-emerald-900/10 border border-emerald-100 dark:border-emerald-900/30 rounded-xl p-6 text-center">
                    <div className="w-12 h-12 bg-emerald-100 dark:bg-emerald-900/40 rounded-full flex items-center justify-center mx-auto mb-3">
                      <CheckCircle className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
                    </div>
                    <h3 className="text-emerald-900 dark:text-emerald-300 font-bold">This Ticket is Resolved</h3>
                    <p className="text-emerald-700 dark:text-emerald-500 text-sm">Case has been settled and finalized. No further comments can be added.</p>
                  </div>
                )}
                <div className="pt-4 border-t border-gray-100 dark:border-slate-700 space-y-4">
                  {(ticket.timeline || []).filter(e => e.type === 'update' && e.meta?.text).map((entry, idx) => {
                    const isSolution = entry.meta?.isClosing;
                    return (
                      <div 
                        key={idx} 
                        className={`flex flex-col gap-1 p-4 rounded-lg border transition-all ${
                          isSolution 
                            ? 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-300 dark:border-emerald-700/50 shadow-sm ring-1 ring-emerald-400/20 shadow-emerald-100/50 dark:shadow-none' 
                            : 'bg-gray-50 dark:bg-slate-800/50 border-gray-100 dark:border-slate-700/50'
                        }`}
                      >
                        {isSolution && (
                          <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 font-black text-[10px] uppercase tracking-[0.1em] mb-2 px-2 py-0.5 bg-emerald-200/50 dark:bg-emerald-800/30 rounded w-fit">
                            <Trophy className="w-3 h-3" />
                            Official Resolution
                          </div>
                        )}
                        <div className={`text-sm whitespace-pre-wrap break-words ${
                          isSolution ? 'text-emerald-900 dark:text-emerald-100 font-medium' : 'text-gray-800 dark:text-white'
                        }`}>
                          {entry.meta?.text || ''}
                        </div>
                        <div className={`flex items-center justify-between mt-2 text-[10px] ${
                          isSolution ? 'text-emerald-600 dark:text-emerald-500' : 'text-gray-500 dark:text-slate-400'
                        }`}>
                          <span className="flex items-center gap-1 font-semibold">
                            {entry.user}
                            {isSolution && <CheckCircle className="w-3 h-3" />}
                          </span>
                          <span>{formatIST(entry.date)}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Timeline */}
            <div className="bg-white dark:bg-servicenow-light rounded-xl shadow-sm border border-gray-200 dark:border-servicenow-dark p-6">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                <Clock className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                Ticket Timeline
              </h2>
              <div className="space-y-4">
                {[...(ticket.timeline || [])].reverse().map((entry, index, arr) => (
                  <div key={index} className="flex gap-4">
                    <div className="flex flex-col items-center">
                      <div className={`w-3 h-3 rounded-full ${entry.type === 'create' ? 'bg-blue-500' :
                        entry.type === 'assign' ? 'bg-purple-500' :
                          entry.type === 'update' ? 'bg-orange-500' :
                            'bg-green-500'
                        }`} />
                      {index !== arr.length - 1 && (
                        <div className="w-0.5 h-full bg-gray-200 dark:bg-slate-700 my-1" />
                      )}
                    </div>
                    <div className="flex-1 pb-4">
                      <p className="text-sm font-medium text-gray-900 dark:text-white">
                        {(entry.type === 'update' && entry.meta?.text) ? 'Comment added' : entry.event}
                      </p>
                      <p className="text-xs text-gray-600 dark:text-slate-400 mt-1">
                        {formatIST(entry.date)} • {entry.user}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <div className="bg-white dark:bg-servicenow-light rounded-xl shadow-sm border border-gray-200 dark:border-servicenow-dark p-6">
              <div className="flex items-center gap-2 mb-4">
                <Building className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                <h2 className="text-sm font-semibold text-gray-900 dark:text-white">
                  Customer Info
                </h2>
              </div>
              <div className="space-y-4 text-sm">
                <div>
                  <p className="text-xs font-medium text-gray-500 dark:text-slate-400 uppercase tracking-wide">
                    Company
                  </p>
                  <p className="mt-1 text-gray-900 dark:text-white">{ticket.customerName}</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-gray-500 dark:text-slate-400 uppercase tracking-wide">
                    Customer ID
                  </p>
                  <p className="mt-1 text-gray-900 dark:text-white">{ticket.customerId}</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-gray-500 dark:text-slate-400 uppercase tracking-wide">
                    Contact Person
                  </p>
                  <p className="mt-1 text-gray-900 dark:text-white">{ticket.contactName}</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-gray-500 dark:text-slate-400 uppercase tracking-wide">
                    Phone
                  </p>
                  <p className="mt-1 text-gray-900 dark:text-white">{ticket.phone}</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-gray-500 dark:text-slate-400 uppercase tracking-wide">
                    Email
                  </p>
                  <p className="mt-1 text-gray-900 dark:text-white">{ticket.email}</p>
                </div>
              </div>
            </div>

            {/* Engineer Info */}
            <div className="bg-white dark:bg-servicenow-light rounded-xl shadow-sm border border-gray-200 dark:border-servicenow-dark p-6">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                <User className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                Assigned Engineer
              </h3>
              <div className="space-y-3">
                <div>
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center text-primary-600 dark:text-primary-400 font-medium text-lg">
                      {ticket.assignedEngineer.split(' ').map(n => n[0]).join('')}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-gray-900 dark:text-white">
                        {ticket.assignedEngineer}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-slate-400">
                        Technical Support Engineer
                      </p>
                    </div>
                  </div>
                </div>
                <div className="border-t border-gray-100 dark:border-slate-700 pt-3 mt-3">
                  <div className="grid grid-cols-1 gap-3">
                    <div>
                      <p className="text-xs font-medium text-gray-500 dark:text-slate-400 uppercase tracking-wide">
                        Email
                      </p>
                      <p className="text-sm text-gray-900 dark:text-white">{engineerDisplayEmail}</p>
                    </div>
                    <div>
                      <p className="text-xs font-medium text-gray-500 dark:text-slate-400 uppercase tracking-wide">
                        Phone
                      </p>
                      <p className="text-sm text-gray-900 dark:text-white">{engineerDisplayPhone}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Escalated Engineer (optional second engineer tracking this ticket) */}
            {ticket.escalatedEngineer && (
              <div className="bg-white dark:bg-servicenow-light rounded-xl shadow-sm border border-gray-200 dark:border-servicenow-dark p-6">
                <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                  <ArrowRightCircle className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                  Escalated To
                </h3>
                <div className="space-y-3">
                  <div>
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-full bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center text-amber-700 dark:text-amber-400 font-medium text-lg">
                        {ticket.escalatedEngineer.split(' ').map(n => n[0]).join('')}
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-gray-900 dark:text-white">
                          {ticket.escalatedEngineer}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-slate-400">
                          Escalated Engineer
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="border-t border-gray-100 dark:border-slate-700 pt-3 mt-3">
                    <div className="grid grid-cols-1 gap-3">
                      <div>
                        <p className="text-xs font-medium text-gray-500 dark:text-slate-400 uppercase tracking-wide">
                          Email
                        </p>
                        <p className="text-sm text-gray-900 dark:text-white">{ticket.escalatedEngineerEmail || "N/A"}</p>
                      </div>
                      <div>
                        <p className="text-xs font-medium text-gray-500 dark:text-slate-400 uppercase tracking-wide">
                          Phone
                        </p>
                        <p className="text-sm text-gray-900 dark:text-white">{ticket.escalatedEngineerPhone || "N/A"}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="bg-white dark:bg-servicenow-light rounded-xl shadow-sm border border-gray-200 p-6 space-y-3">
              <h2 className="text-sm font-semibold text-gray-900">
                Quick Actions
              </h2>
              {userRole === 'admin' && (
                <div className="flex items-center gap-2">
                  <select
                    onChange={(e) => {
                      const name = e.target.value;
                      const eng = allUsers.find(x => x.name === name) || engineers.find(x => x.name === name);
                      setIsPendingAssignment(true);
                      setTicket({
                        ...ticket,
                        assignedEngineer: name,
                        engineerEmail: eng ? (eng.email || "") : "",
                        engineerPhone: eng ? (eng.phone || "") : "",
                        liveEngineerEmail: eng ? (eng.email || "") : "",
                        liveEngineerPhone: eng ? (eng.phone || "") : ""
                      });
                    }}
                    value={ticket.assignedEngineer}
                    className="flex-1 text-sm border-gray-300 rounded-md shadow-sm focus:border-primary-500 focus:ring-primary-500"
                  >
                    <option value={ticket.assignedEngineer}>{ticket.assignedEngineer}</option>
                    {availableEngineers?.filter(n => n !== ticket.assignedEngineer).map((name) => (
                      <option key={name} value={name}>{name}</option>
                    ))}
                  </select>
                  <button
                    onClick={handleAssignEngineer}
                    className="px-3 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 text-sm"
                  >
                    Assign
                  </button>
                </div>
              )}

              {ticket.status !== 'Closed' && (
                <>
                  {(ticket.status === 'Pending TAC' || ticket.status === 'Pending with Palo Alto TAC' || ticket.status === 'Pending Customer' || ticket.status === 'Pending from Customer') && (
                    <button
                      onClick={() => handlePendingTACStatus('Open')}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium shadow-md transition-all active:scale-95"
                    >
                      <ArrowRightCircle className="w-4 h-4" />
                      Set Back to Open
                    </button>
                  )}
                  {ticket.status !== 'Pending TAC' && ticket.status !== 'Pending with Palo Alto TAC' && (
                    <button
                      onClick={() => handlePendingTACStatus('Pending TAC')}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 bg-amber-500 text-white rounded-lg hover:bg-amber-600 text-sm font-medium shadow-md transition-all active:scale-95"
                    >
                      <Clock className="w-4 h-4" />
                      Pending TAC
                    </button>
                  )}
                  {ticket.status !== 'Pending Customer' && ticket.status !== 'Pending from Customer' && (
                    <button
                      onClick={() => handlePendingTACStatus('Pending Customer')}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 text-sm font-medium shadow-md transition-all active:scale-95"
                    >
                      <Clock className="w-4 h-4" />
                      Pending Customer
                    </button>
                  )}
                </>
              )}
              <button
                onClick={() => setShowResolveModal(true)}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 bg-rose-600 text-white rounded-lg hover:bg-rose-700 text-sm font-medium shadow-md transition-all active:scale-95"
              >
                <Power className="w-4 h-4" />
                Close Ticket
              </button>
              <button
                onClick={handleOpenWorklogModal}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium shadow-md transition-all active:scale-95"
              >
                <Plus className="w-4 h-4" />
                Add to Worklog
              </button>
              <button
                onClick={() => window.print()}
                className="w-full inline-flex items-center justify-center px-4 py-2 bg-white text-gray-800 border border-gray-300 rounded-lg hover:bg-gray-50 text-sm font-medium"
              >
                Print Details
              </button>
            </div>

            {/* Rough Sheet */}
            <div className="bg-white dark:bg-servicenow-light rounded-xl shadow-sm border border-gray-200 p-6 space-y-3">
              <h2 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
                <StickyNote className="w-5 h-5 text-primary-600" />
                Rough Sheet
              </h2>

              {isRoughNotesEditing ? (
                <textarea
                  value={ticket.roughNotes}
                  onChange={(e) => setTicket({ ...ticket, roughNotes: e.target.value })}
                  rows={10}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none resize-none text-sm"
                  placeholder="Type your notes here..."
                />
              ) : (
                <div className="w-full px-3 py-2 border border-gray-200 rounded-lg bg-gray-50 min-h-[150px] text-sm text-gray-700 whitespace-pre-wrap break-all overflow-hidden">
                  {ticket.roughNotes || "No notes yet..."}
                </div>
              )}

              <div className="flex gap-2">
                {isRoughNotesEditing ? (
                  <button
                    onClick={handleSaveRoughNotes}
                    className="flex-1 inline-flex items-center justify-center px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 text-sm font-medium"
                  >
                    Save Draft
                  </button>
                ) : (
                  <button
                    onClick={() => setIsRoughNotesEditing(true)}
                    className="flex-1 inline-flex items-center justify-center px-4 py-2 bg-white text-gray-800 border border-gray-300 rounded-lg hover:bg-gray-50 text-sm font-medium"
                  >
                    Edit
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Add to Worklog Modal */}
      {showWorklogModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-servicenow-light rounded-2xl w-full max-w-md shadow-2xl border border-gray-100 dark:border-servicenow-dark overflow-hidden animate-fade-in-up">
            <div className="bg-primary-600 p-6 flex justify-between items-center text-white">
               <div>
                 <h2 className="text-xl font-bold">Add Worklog</h2>
                 <p className="text-primary-100 text-sm">Log your activity for this ticket</p>
               </div>
               <button onClick={() => setShowWorklogModal(false)} className="hover:bg-primary-700 p-2 rounded-full transition-colors">
                 <Power className="w-5 h-5 rotate-45" />
               </button>
            </div>
            
            <form onSubmit={handleWorklogSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1">Date</label>
                <input
                  type="date"
                  required
                  value={worklogForm.date}
                  onChange={(e) => setWorklogForm({ ...worklogForm, date: e.target.value })}
                  className="w-full px-4 py-2.5 bg-gray-50 dark:bg-servicenow-dark border border-gray-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1">From</label>
                  <TimeInput
                    value={worklogForm.fromTime}
                    onChange={(val) => setWorklogForm({ ...worklogForm, fromTime: val })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1">To</label>
                  <TimeInput
                    value={worklogForm.toTime}
                    onChange={(val) => setWorklogForm({ ...worklogForm, toTime: val })}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1">Activity</label>
                <textarea
                  required
                  rows="4"
                  value={worklogForm.activity}
                  onChange={(e) => setWorklogForm({ ...worklogForm, activity: e.target.value })}
                  className="w-full px-4 py-2.5 bg-gray-50 dark:bg-servicenow-dark border border-gray-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none dark:text-white resize-none"
                  placeholder="Describe what you did..."
                />
              </div>

              <div className="pt-4 flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowWorklogModal(false)}
                  className="flex-1 px-4 py-3 border border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-300 rounded-xl hover:bg-gray-50 dark:hover:bg-slate-800 transition-colors font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingWorklog}
                  className="flex-1 px-4 py-3 bg-primary-600 text-white rounded-xl hover:bg-primary-700 disabled:opacity-50 transition-all font-bold shadow-lg shadow-primary-500/20"
                >
                  {isSubmittingWorklog ? 'Saving...' : 'Add Worklog'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Resolution Confirmation Modal */}
      {showResolveModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/70 backdrop-blur-md transition-all duration-300">
           <div className="bg-white dark:bg-servicenow-light rounded-2xl w-full max-w-lg shadow-2xl border border-white/20 dark:border-slate-700/50 overflow-hidden transform transition-all animate-bounce-in">
              <div className="p-8 text-center space-y-6">
                 <div className="w-20 h-20 bg-emerald-100 dark:bg-emerald-900/30 rounded-full flex items-center justify-center mx-auto mb-4 border-4 border-emerald-50 dark:border-emerald-900/50">
                    <CheckCircle className="w-12 h-12 text-emerald-600 dark:text-emerald-400" />
                 </div>
                 
                 <div className="space-y-2">
                    <h2 className="text-2xl font-black text-gray-900 dark:text-white">Confirm Resolution</h2>
                    <p className="text-gray-600 dark:text-slate-400 max-w-sm mx-auto leading-relaxed">
                       Are you sure you want to mark this ticket as <span className="text-emerald-600 font-bold">Resolved</span>? 
                       Confirm that you have provided the complete solution in your comment.
                    </p>
                 </div>

                 <div className="flex flex-col sm:flex-row gap-4 pt-4">
                    <button
                      onClick={() => setShowResolveModal(false)}
                      className="flex-1 px-6 py-3.5 bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-300 rounded-xl hover:bg-gray-200 dark:hover:bg-slate-700 transition-all font-bold text-base"
                    >
                      Back to Editing
                    </button>
                    <button
                      onClick={() => {
                        setShowResolveModal(false);
                        handleCloseTicket();
                      }}
                      className="flex-1 px-6 py-3.5 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 hover:shadow-lg hover:shadow-emerald-500/30 transition-all font-black text-base active:scale-95"
                    >
                      Yes, Close Ticket
                    </button>
                 </div>
              </div>
              
              <div className="bg-emerald-50 dark:bg-emerald-900/10 py-3 px-6 border-t border-emerald-100 dark:border-emerald-900/20">
                 <p className="text-[10px] text-emerald-700 dark:text-emerald-500 font-bold uppercase tracking-widest text-center">
                    Final Resolution Action • ID: {ticket.ticketNumber || ticket.id}
                 </p>
              </div>
           </div>
        </div>
      )}
    </EngineerLayout>
  );
}
