import api from "@/lib/api";

export const getPublishedJobs = async () => {
  const response = await api.get("/recruitment/employee/jobs/");
  return response.data;
};

export const applyForJob = async (jobId: number, resumeId: number) => {
  const response = await api.post("/recruitment/employee/applications/", {
    job: jobId,
    resume: resumeId,
  });

  return response.data;
};

export const getMyApplications = async () => {
  const response = await api.get("/recruitment/employee/my-applications/");
  return response.data;
};