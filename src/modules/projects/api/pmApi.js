// src/modules/projects/api/pmApi.js
// All PM module API calls — uses the same token pattern as the rest of the app

const API_URL = import.meta.env.VITE_API_URL || `http://${window.location.hostname}:5000`;

const getHeaders = () => ({
  "Content-Type": "application/json",
  Authorization: `Bearer ${localStorage.getItem("token")}`,
});

const handleResponse = async (res) => {
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || `HTTP ${res.status}`);
  return data;
};

// ── Workspaces ──────────────────────────────────────────────────────────────
export const pmApi = {
  // Workspaces
  listWorkspaces: () =>
    fetch(`${API_URL}/api/pm/workspaces`, { headers: getHeaders() }).then(handleResponse),

  createWorkspace: (body) =>
    fetch(`${API_URL}/api/pm/workspaces`, {
      method: "POST", headers: getHeaders(), body: JSON.stringify(body),
    }).then(handleResponse),

  getWorkspace: (wsId) =>
    fetch(`${API_URL}/api/pm/workspaces/${wsId}`, { headers: getHeaders() }).then(handleResponse),

  updateWorkspace: (wsId, body) =>
    fetch(`${API_URL}/api/pm/workspaces/${wsId}`, {
      method: "PATCH", headers: getHeaders(), body: JSON.stringify(body),
    }).then(handleResponse),

  listWorkspaceMembers: (wsId) =>
    fetch(`${API_URL}/api/pm/workspaces/${wsId}/members`, { headers: getHeaders() }).then(handleResponse),

  listAvailableUsers: (wsId) =>
    fetch(`${API_URL}/api/pm/workspaces/${wsId}/available-users`, { headers: getHeaders() }).then(handleResponse),

  addWorkspaceMember: (wsId, body) =>
    fetch(`${API_URL}/api/pm/workspaces/${wsId}/members`, {
      method: "POST", headers: getHeaders(), body: JSON.stringify(body),
    }).then(handleResponse),

  removeWorkspaceMember: (wsId, uid) =>
    fetch(`${API_URL}/api/pm/workspaces/${wsId}/members/${uid}`, {
      method: "DELETE", headers: getHeaders(),
    }).then(handleResponse),

  // Projects
  listProjects: (wsId, params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return fetch(`${API_URL}/api/pm/workspaces/${wsId}/projects${qs ? `?${qs}` : ""}`, {
      headers: getHeaders(),
    }).then(handleResponse);
  },

  createProject: (wsId, body) =>
    fetch(`${API_URL}/api/pm/workspaces/${wsId}/projects`, {
      method: "POST", headers: getHeaders(), body: JSON.stringify(body),
    }).then(handleResponse),

  getProject: (wsId, pid) =>
    fetch(`${API_URL}/api/pm/workspaces/${wsId}/projects/${pid}`, { headers: getHeaders() }).then(handleResponse),

  updateProject: (wsId, pid, body) =>
    fetch(`${API_URL}/api/pm/workspaces/${wsId}/projects/${pid}`, {
      method: "PATCH", headers: getHeaders(), body: JSON.stringify(body),
    }).then(handleResponse),

  listProjectMembers: (wsId, pid) =>
    fetch(`${API_URL}/api/pm/workspaces/${wsId}/projects/${pid}/members`, { headers: getHeaders() }).then(handleResponse),

  listAvailableProjectMembers: (wsId, pid) =>
    fetch(`${API_URL}/api/pm/workspaces/${wsId}/projects/${pid}/available-members`, { headers: getHeaders() }).then(handleResponse),

  addProjectMember: (wsId, pid, body) =>
    fetch(`${API_URL}/api/pm/workspaces/${wsId}/projects/${pid}/members`, {
      method: "POST", headers: getHeaders(), body: JSON.stringify(body),
    }).then(handleResponse),

  removeProjectMember: (wsId, pid, uid) =>
    fetch(`${API_URL}/api/pm/workspaces/${wsId}/projects/${pid}/members/${uid}`, {
      method: "DELETE", headers: getHeaders(),
    }).then(handleResponse),

  listStates: (wsId, pid) =>
    fetch(`${API_URL}/api/pm/workspaces/${wsId}/projects/${pid}/states`, { headers: getHeaders() }).then(handleResponse),

  listLabels: (wsId, pid) =>
    fetch(`${API_URL}/api/pm/workspaces/${wsId}/projects/${pid}/labels`, { headers: getHeaders() }).then(handleResponse),

  // Cycles
  listCycles: (wsId, pid) =>
    fetch(`${API_URL}/api/pm/workspaces/${wsId}/projects/${pid}/cycles`, { headers: getHeaders() }).then(handleResponse),

  createCycle: (wsId, pid, body) =>
    fetch(`${API_URL}/api/pm/workspaces/${wsId}/projects/${pid}/cycles`, {
      method: "POST", headers: getHeaders(), body: JSON.stringify(body),
    }).then(handleResponse),

  getCycle: (wsId, pid, cid) =>
    fetch(`${API_URL}/api/pm/workspaces/${wsId}/projects/${pid}/cycles/${cid}`, { headers: getHeaders() }).then(handleResponse),

  updateCycle: (wsId, pid, cid, body) =>
    fetch(`${API_URL}/api/pm/workspaces/${wsId}/projects/${pid}/cycles/${cid}`, {
      method: "PATCH", headers: getHeaders(), body: JSON.stringify(body),
    }).then(handleResponse),

  deleteCycle: (wsId, pid, cid) =>
    fetch(`${API_URL}/api/pm/workspaces/${wsId}/projects/${pid}/cycles/${cid}`, {
      method: "DELETE", headers: getHeaders(),
    }).then(handleResponse),

  addWorkItemToCycle: (wsId, pid, cid, iid) =>
    fetch(`${API_URL}/api/pm/workspaces/${wsId}/projects/${pid}/cycles/${cid}/work-items/${iid}`, {
      method: "POST", headers: getHeaders(),
    }).then(handleResponse),

  removeWorkItemFromCycle: (wsId, pid, cid, iid) =>
    fetch(`${API_URL}/api/pm/workspaces/${wsId}/projects/${pid}/cycles/${cid}/work-items/${iid}`, {
      method: "DELETE", headers: getHeaders(),
    }).then(handleResponse),

  // Issues (Work Items)
  listIssues: (wsId, pid, params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return fetch(`${API_URL}/api/pm/workspaces/${wsId}/projects/${pid}/issues${qs ? `?${qs}` : ""}`, {
      headers: getHeaders(),
    }).then(handleResponse);
  },

  createIssue: (wsId, pid, body) =>
    fetch(`${API_URL}/api/pm/workspaces/${wsId}/projects/${pid}/issues`, {
      method: "POST", headers: getHeaders(), body: JSON.stringify(body),
    }).then(handleResponse),

  getIssue: (wsId, pid, iid) =>
    fetch(`${API_URL}/api/pm/workspaces/${wsId}/projects/${pid}/issues/${iid}`, { headers: getHeaders() }).then(handleResponse),

  updateIssue: (wsId, pid, iid, body) =>
    fetch(`${API_URL}/api/pm/workspaces/${wsId}/projects/${pid}/issues/${iid}`, {
      method: "PATCH", headers: getHeaders(), body: JSON.stringify(body),
    }).then(handleResponse),

  deleteIssue: (wsId, pid, iid) =>
    fetch(`${API_URL}/api/pm/workspaces/${wsId}/projects/${pid}/issues/${iid}`, {
      method: "DELETE", headers: getHeaders(),
    }).then(handleResponse),

  addAssignee: (wsId, pid, iid, uid) =>
    fetch(`${API_URL}/api/pm/workspaces/${wsId}/projects/${pid}/issues/${iid}/assignees/${uid}`, {
      method: "POST", headers: getHeaders(),
    }).then(handleResponse),

  removeAssignee: (wsId, pid, iid, uid) =>
    fetch(`${API_URL}/api/pm/workspaces/${wsId}/projects/${pid}/issues/${iid}/assignees/${uid}`, {
      method: "DELETE", headers: getHeaders(),
    }).then(handleResponse),

  getIssueActivity: (wsId, pid, iid) =>
    fetch(`${API_URL}/api/pm/workspaces/${wsId}/projects/${pid}/issues/${iid}/activity`, { headers: getHeaders() }).then(handleResponse),

  getComments: (wsId, pid, iid) =>
    fetch(`${API_URL}/api/pm/workspaces/${wsId}/projects/${pid}/issues/${iid}/comments`, { headers: getHeaders() }).then(handleResponse),

  createComment: (wsId, pid, iid, body) =>
    fetch(`${API_URL}/api/pm/workspaces/${wsId}/projects/${pid}/issues/${iid}/comments`, {
      method: "POST", headers: getHeaders(), body: JSON.stringify(body),
    }).then(handleResponse),

  deleteComment: (wsId, pid, iid, cid) =>
    fetch(`${API_URL}/api/pm/workspaces/${wsId}/projects/${pid}/issues/${iid}/comments/${cid}`, {
      method: "DELETE", headers: getHeaders(),
    }).then(handleResponse),

  getTicketLinks: (wsId, pid, iid) =>
    fetch(`${API_URL}/api/pm/workspaces/${wsId}/projects/${pid}/issues/${iid}/ticket-links`, { headers: getHeaders() }).then(handleResponse),

  addTicketLink: (wsId, pid, iid, ticket_id) =>
    fetch(`${API_URL}/api/pm/workspaces/${wsId}/projects/${pid}/issues/${iid}/ticket-links`, {
      method: "POST", headers: getHeaders(), body: JSON.stringify({ ticket_id }),
    }).then(handleResponse),

  removeTicketLink: (wsId, pid, iid, ticketId) =>
    fetch(`${API_URL}/api/pm/workspaces/${wsId}/projects/${pid}/issues/${iid}/ticket-links/${ticketId}`, {
      method: "DELETE", headers: getHeaders(),
    }).then(handleResponse),

  searchTickets: (q) =>
    fetch(`${API_URL}/api/pm/tickets/search?q=${encodeURIComponent(q)}`, {
      headers: getHeaders(),
    }).then(handleResponse),

  // Notifications
  getNotifications: (unread_only = false) =>
    fetch(`${API_URL}/api/pm/notifications${unread_only ? "?unread_only=true" : ""}`, { headers: getHeaders() }).then(handleResponse),

  markNotificationRead: (id) =>
    fetch(`${API_URL}/api/pm/notifications/${id}/read`, {
      method: "PATCH", headers: getHeaders(),
    }).then(handleResponse),

  markAllRead: () =>
    fetch(`${API_URL}/api/pm/notifications/read-all`, {
      method: "PATCH", headers: getHeaders(),
    }).then(handleResponse),

  // My Work
  getMyWork: () =>
    fetch(`${API_URL}/api/pm/my-work`, { headers: getHeaders() }).then(handleResponse),

  // File Upload
  uploadImage: (file) => {
    const formData = new FormData();
    formData.append("image", file);
    return fetch(`${API_URL}/api/pm/upload-image`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`
      },
      body: formData
    }).then(handleResponse);
  }
};
