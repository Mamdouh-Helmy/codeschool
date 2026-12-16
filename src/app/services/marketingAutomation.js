/**
 * Marketing follow-up hook triggered after student evaluation.
 * Keeps StudentEvaluation.triggerMarketingFollowup safe when optional automation is configured.
 */
export async function triggerEvaluationFollowup(evaluationId, userId) {
  console.log("ℹ️ Marketing evaluation followup queued:", {
    evaluationId: evaluationId?.toString?.() || evaluationId,
    userId: userId?.toString?.() || userId || null,
  });
  return { success: true };
}
