// Owner selection and dual confirmation are independent of ratings.
export function assistanceState(report, offer, vote, receipt) {
  if (vote)
    return typeof vote.peerYes !== "boolean"
      ? "بانتظار تأكيدك"
      : vote.ownerYes && vote.peerYes
        ? "تم تأكيد نجاح الإنقاذ"
        : "لم يتأكد نجاح الإنقاذ";
  if (receipt) return "أكد المبلّغ مشاركتك";
  if (!report || !offer) return "التفاصيل غير متاحة";
  if (report.status === "resolved") return "أُغلق البلاغ دون تأكيد مرتبط بمشاركتك";
  return "عرض مساعدة على بلاغ مفتوح";
}
