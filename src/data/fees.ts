import type { FeeRecord, FeeStatus } from "@/types";
import { students } from "./students";
import { classes } from "./classes";
import { randInt, pick } from "./names";

function className(id: string) {
  const c = classes.find((c) => c.id === id);
  return c ? `${c.name}-${c.section}` : "";
}

export const fees: FeeRecord[] = students.map((s, i) => {
  const totalFee = 45000 + (parseInt(s.className, 10) || 5) * 2000;
  const statuses: FeeStatus[] = ["Paid", "Paid", "Paid", "Partial", "Pending", "Overdue"];
  const status = statuses[i % statuses.length];
  let paid = totalFee;
  if (status === "Partial") paid = Math.round(totalFee * 0.6);
  if (status === "Pending" || status === "Overdue") paid = Math.round(totalFee * randInt(0, 3) / 10);
  return {
    id: `FEE${(i + 1).toString().padStart(4, "0")}`,
    studentId: s.id,
    studentName: s.name,
    classId: s.classId,
    className: className(s.classId),
    totalFee,
    paid,
    pending: totalFee - paid,
    dueDate: status === "Overdue" ? "2026-08-10" : "2026-09-15",
    status,
    lastPaymentDate: paid > 0 ? pick(["2026-07-05", "2026-06-12", "2026-08-01", "2026-07-22"]) : undefined,
  };
});

export function getFeeForStudent(studentId: string) {
  return fees.find((f) => f.studentId === studentId);
}
