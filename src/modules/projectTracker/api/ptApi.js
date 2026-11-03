// src/modules/projectTracker/api/ptApi.js
// Project & POC Tracker API calls — same fetch + bearer-token pattern as the rest of the app.

import { API_URL } from "../../../config/api.js";

const getHeaders = () => ({
  "Content-Type": "application/json",
  Authorization: `Bearer ${localStorage.getItem("token")}`,
});

const handleResponse = async (res) => {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || `HTTP ${res.status}`);
  return data;
};

const get = (path) => fetch(`${API_URL}${path}`, { headers: getHeaders() }).then(handleResponse);
const post = (path, body) =>
  fetch(`${API_URL}${path}`, { method: "POST", headers: getHeaders(), body: JSON.stringify(body) }).then(handleResponse);
const patch = (path, body) =>
  fetch(`${API_URL}${path}`, { method: "PATCH", headers: getHeaders(), body: JSON.stringify(body) }).then(handleResponse);
const del = (path) => fetch(`${API_URL}${path}`, { method: "DELETE", headers: getHeaders() }).then(handleResponse);

const BASE = "/api/project-tracker";

export const ptApi = {
  // Guidelines / Approach
  getGuidelines: () => get(`${BASE}/guidelines`),
  updateGuidelines: (content) => patch(`${BASE}/guidelines`, { content }),

  // Templates
  listTemplates: (type) => get(`${BASE}/templates${type ? `?type=${type}` : ""}`),
  getTemplate: (id) => get(`${BASE}/templates/${id}`),
  createTemplate: (body) => post(`${BASE}/templates`, body),
  updateTemplate: (id, body) => patch(`${BASE}/templates/${id}`, body),
  deleteTemplate: (id) => del(`${BASE}/templates/${id}`),

  createTemplateMilestone: (templateId, body) => post(`${BASE}/templates/${templateId}/milestones`, body),
  updateTemplateMilestone: (id, body) => patch(`${BASE}/templates/milestones/${id}`, body),
  deleteTemplateMilestone: (id) => del(`${BASE}/templates/milestones/${id}`),

  createTemplateTask: (milestoneId, body) => post(`${BASE}/templates/milestones/${milestoneId}/tasks`, body),
  updateTemplateTask: (id, body) => patch(`${BASE}/templates/tasks/${id}`, body),
  deleteTemplateTask: (id) => del(`${BASE}/templates/tasks/${id}`),

  createTemplatePrerequisite: (taskId, body) => post(`${BASE}/templates/tasks/${taskId}/prerequisites`, body),
  updateTemplatePrerequisite: (id, body) => patch(`${BASE}/templates/prerequisites/${id}`, body),
  deleteTemplatePrerequisite: (id) => del(`${BASE}/templates/prerequisites/${id}`),

  createTemplateDiscoveryQuestion: (templateId, body) => post(`${BASE}/templates/${templateId}/discovery-questions`, body),
  updateTemplateDiscoveryQuestion: (id, body) => patch(`${BASE}/templates/discovery-questions/${id}`, body),
  deleteTemplateDiscoveryQuestion: (id) => del(`${BASE}/templates/discovery-questions/${id}`),

  createTemplateGoliveItem: (templateId, body) => post(`${BASE}/templates/${templateId}/golive-items`, body),
  updateTemplateGoliveItem: (id, body) => patch(`${BASE}/templates/golive-items/${id}`, body),
  deleteTemplateGoliveItem: (id) => del(`${BASE}/templates/golive-items/${id}`),

  // Projects / POCs
  listProjects: (type, { mine } = {}) => {
    const params = new URLSearchParams();
    if (type) params.set("type", type);
    if (mine) params.set("mine", "true");
    const qs = params.toString();
    return get(`${BASE}/projects${qs ? `?${qs}` : ""}`);
  },
  getProject: (id) => get(`${BASE}/projects/${id}`),
  createProject: (body) => post(`${BASE}/projects`, body),
  updateProject: (id, body) => patch(`${BASE}/projects/${id}`, body),
  deleteProject: (id) => del(`${BASE}/projects/${id}`),
  exportProject: async (id, fallbackName = "project") => {
    const res = await fetch(`${API_URL}${BASE}/projects/${id}/export`, { headers: getHeaders() });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.message || `HTTP ${res.status}`);
    }
    const disposition = res.headers.get("Content-Disposition") || "";
    const match = disposition.match(/filename="?([^"]+)"?/);
    const filename = match ? match[1] : `${fallbackName}_tracker.xlsx`;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },

  createMilestone: (projectId, body) => post(`${BASE}/projects/${projectId}/milestones`, body),
  updateMilestone: (id, body) => patch(`${BASE}/milestones/${id}`, body),
  deleteMilestone: (id) => del(`${BASE}/milestones/${id}`),

  createTask: (milestoneId, body) => post(`${BASE}/milestones/${milestoneId}/tasks`, body),
  updateTask: (id, body) => patch(`${BASE}/tasks/${id}`, body),
  deleteTask: (id) => del(`${BASE}/tasks/${id}`),

  createPrerequisite: (taskId, body) => post(`${BASE}/tasks/${taskId}/prerequisites`, body),
  updatePrerequisite: (id, body) => patch(`${BASE}/prerequisites/${id}`, body),
  deletePrerequisite: (id) => del(`${BASE}/prerequisites/${id}`),

  createDiscoveryQuestion: (projectId, body) => post(`${BASE}/projects/${projectId}/discovery-questions`, body),
  updateDiscoveryQuestion: (id, body) => patch(`${BASE}/discovery-questions/${id}`, body),
  deleteDiscoveryQuestion: (id) => del(`${BASE}/discovery-questions/${id}`),

  createQuestion: (projectId, body) => post(`${BASE}/projects/${projectId}/questions`, body),
  updateQuestion: (id, body) => patch(`${BASE}/questions/${id}`, body),
  deleteQuestion: (id) => del(`${BASE}/questions/${id}`),

  createTacCase: (projectId, body) => post(`${BASE}/projects/${projectId}/tac-cases`, body),
  updateTacCase: (id, body) => patch(`${BASE}/tac-cases/${id}`, body),
  deleteTacCase: (id) => del(`${BASE}/tac-cases/${id}`),

  createGoliveItem: (projectId, body) => post(`${BASE}/projects/${projectId}/golive-items`, body),
  updateGoliveItem: (id, body) => patch(`${BASE}/golive-items/${id}`, body),
  deleteGoliveItem: (id) => del(`${BASE}/golive-items/${id}`),

  // Existing master data, reused (not duplicated)
  listCustomers: () => get(`/api/customers`),
  listEmployees: () => get(`/api/auth/users`),
};
