export { API, ApiError, WS_URL, jsonPost, jsonPut, request } from "./client";
export { configApi, type ModelGroupsResponse } from "./config";
export { interviewApi } from "./interview";
export {
  practiceApi,
  type AnalyseAnswerResponse,
  type PracticeSectionType,
} from "./practice";
export { progressApi } from "./progress";
export { questionsApi, type QuestionPayload } from "./questions";
export { resumeApi, type GeneratedBatchResponse } from "./resume";

import { configApi } from "./config";
import { interviewApi } from "./interview";
import { practiceApi } from "./practice";
import { progressApi } from "./progress";
import { questionsApi } from "./questions";
import { resumeApi } from "./resume";

export const api = {
  ...configApi,
  ...interviewApi,
  ...questionsApi,
  ...resumeApi,
  ...progressApi,
  ...practiceApi,
};
