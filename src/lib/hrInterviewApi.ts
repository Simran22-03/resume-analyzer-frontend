import { api } from "@/lib/api";

export type HRInterviewStatus =
  | "scheduled"
  | "completed"
  | "cancelled"
  | "rescheduled"
  | "no_show";

export type HRInterviewDecision =
  | "pending"
  | "next_round"
  | "selected"
  | "rejected"
  | "on_hold";

export type HRInterviewType = "technical" | "hr" | "mixed" | "managerial";
export type HRInterviewMode = "online" | "offline";

export interface CandidateApplication {
  id: number;
  candidate_name: string;
  candidate_email: string;
  job_title: string;
  department: string;
  stage: string;
  applied_at: string;
}

export interface InterviewQuestion {
  id: number;
  question_text: string;
  category: string;
  source: "ai" | "hr" | string;
  sort_order: number;
  created_at?: string;
}

export interface InterviewEvaluation {
  id?: number;
  technical_score: number;
  communication_score: number;
  problem_solving_score: number;
  role_fit_score: number;
  overall_score: number;
  strengths: string;
  improvement_areas: string;
  interviewer_feedback: string;
  private_notes: string;
}

export interface HRInterview {
  id: number;
  application: number;
  candidate: CandidateApplication;
  round_number: number;
  round_title: string;
  interview_type: HRInterviewType;
  mode: HRInterviewMode;
  scheduled_at: string;
  duration_minutes: number;
  interviewer_name: string;
  interviewer_email: string;
  meeting_url: string;
  location: string;
  instructions: string;
  status: HRInterviewStatus;
  decision: HRInterviewDecision;
  internal_notes: string;
  invitation_sent_at: string | null;
  reminder_sent_at: string | null;
  questions: InterviewQuestion[];
  evaluation?: InterviewEvaluation | null;
  created_at?: string;
  updated_at?: string;
}

export interface CreateHRInterviewPayload {
  application: number;
  round_number: number;
  round_title: string;
  interview_type: HRInterviewType;
  mode: HRInterviewMode;
  scheduled_at: string;
  duration_minutes: number;
  interviewer_name: string;
  interviewer_email?: string;
  meeting_url?: string;
  location?: string;
  instructions?: string;
}

const BASE_URL = "/hr-interviews/";

function getList<T>(data: T[] | { results?: T[] }): T[] {
  if (Array.isArray(data)) return data;
  return Array.isArray(data.results) ? data.results : [];
}

export const hrInterviewApi = {
  async dashboard() {
    const response = await api.get(`${BASE_URL}dashboard/`);
    return response.data;
  },

  async candidates(): Promise<CandidateApplication[]> {
    const response = await api.get(`${BASE_URL}applications/`);
    return getList<CandidateApplication>(response.data);
  },

  async list(): Promise<HRInterview[]> {
    const response = await api.get(BASE_URL);
    return getList<HRInterview>(response.data);
  },

  async create(payload: CreateHRInterviewPayload): Promise<HRInterview> {
    const response = await api.post(BASE_URL, payload);
    return response.data;
  },

  async update(id: number, payload: Partial<CreateHRInterviewPayload>) {
    const response = await api.patch(`${BASE_URL}${id}/`, payload);
    return response.data as HRInterview;
  },

  async remove(id: number) {
    return api.delete(`${BASE_URL}${id}/`);
  },

  async generate(id: number, count = 10) {
    const response = await api.post(`${BASE_URL}${id}/questions/generate/`, {
      count,
    });
    return response.data;
  },

  async addQuestion(
    id: number,
    payload: { question_text: string; category?: string; sort_order?: number },
  ) {
    const response = await api.post(`${BASE_URL}${id}/questions/`, payload);
    return response.data as InterviewQuestion;
  },

  async updateQuestion(
    id: number,
    questionId: number,
    payload: Partial<Pick<InterviewQuestion, "question_text" | "category" | "sort_order">>,
  ) {
    const response = await api.patch(
      `${BASE_URL}${id}/questions/${questionId}/`,
      payload,
    );
    return response.data as InterviewQuestion;
  },

  async deleteQuestion(id: number, questionId: number) {
    return api.delete(`${BASE_URL}${id}/questions/${questionId}/`);
  },

  async saveEvaluation(
    id: number,
    payload: Omit<InterviewEvaluation, "id" | "overall_score">,
  ) {
    const response = await api.put(`${BASE_URL}${id}/evaluation/`, payload);
    return response.data;
  },

  async decision(id: number, decision: HRInterviewDecision) {
    const response = await api.patch(`${BASE_URL}${id}/decision/`, {
      decision,
    });
    return response.data;
  },

  async sendEmail(id: number, reminder = false) {
    const response = await api.post(`${BASE_URL}${id}/email/`, { reminder });
    return response.data;
  },
};
