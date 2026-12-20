export async function recordAudit(prisma, {
  userId,
  entityType,
  entityId,
  date = null,
  action,
  summary,
  before = null,
  after = null,
}) {
  return prisma.auditLog.create({
    data: {
      userId,
      entityType,
      entityId,
      date,
      action,
      summary,
      before: before ?? undefined,
      after: after ?? undefined,
    },
  });
}
