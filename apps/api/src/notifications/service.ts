import { config } from "../config.js";
import { createMockSendGridProvider, type EmailProvider } from "./provider.js";
import { recordNotification } from "./repository.js";
import { auditCompleteTemplate, reengagementTemplate, welcomeEmailTemplate } from "./templates.js";

const provider: EmailProvider = createMockSendGridProvider();

export async function sendEmail(input: { to: string; subject: string; html: string; text?: string }): Promise<{ id: string }> {
  return provider.send({
    to: input.to,
    from: config.emailFrom,
    subject: input.subject,
    html: input.html,
    text: input.text
  });
}

export async function sendWelcomeEmail(input: {
  userId: string;
  tenantId: string;
  email: string;
  displayName?: string | null;
  tenantName: string;
}): Promise<void> {
  const dedupeKey = `welcome:${input.userId}`;
  const inserted = await recordNotification({
    tenantId: input.tenantId,
    userId: input.userId,
    notificationType: "welcome",
    dedupeKey,
    payload: { email: input.email }
  });
  if (!inserted) return;
  const template = welcomeEmailTemplate({ displayName: input.displayName, tenantName: input.tenantName });
  await sendEmail({ to: input.email, ...template });
}

export async function sendAuditCompleteEmail(input: {
  userId: string;
  tenantId: string;
  uploadId: string;
  email: string;
  displayName?: string | null;
  rowsRead: number;
  rowsInserted: number;
  rowsErrored: number;
}): Promise<void> {
  const dedupeKey = `audit_complete:${input.uploadId}`;
  const inserted = await recordNotification({
    tenantId: input.tenantId,
    userId: input.userId,
    notificationType: "audit_complete",
    dedupeKey,
    payload: { uploadId: input.uploadId }
  });
  if (!inserted) return;
  const template = auditCompleteTemplate(input);
  await sendEmail({ to: input.email, ...template });
}

export async function sendReengagementEmail(input: {
  userId: string;
  tenantId: string;
  email: string;
  displayName?: string | null;
}): Promise<void> {
  const keyDate = new Date().toISOString().slice(0, 10);
  const dedupeKey = `reengagement:${input.userId}:${keyDate}`;
  const inserted = await recordNotification({
    tenantId: input.tenantId,
    userId: input.userId,
    notificationType: "reengagement",
    dedupeKey,
    payload: { date: keyDate }
  });
  if (!inserted) return;
  const template = reengagementTemplate({ displayName: input.displayName });
  await sendEmail({ to: input.email, ...template });
}

