/** @typedef {"accident" | "injured" | "sick"} SOSCaseType */
/** @typedef {{ caseType: SOSCaseType, description: string, imageUrl?: string | null, imagePublicId?: string | null }} SOSSubmission */
/** @typedef {SOSSubmission & { id: string }} SOSReport */

/** @type {Record<SOSCaseType, string>} */
export const caseTypeLabels = {
  accident: "حالة حادث",
  injured: "حيوان مصاب",
  sick: "حيوان مريض",
};
