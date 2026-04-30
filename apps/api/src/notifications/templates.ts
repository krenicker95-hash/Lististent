import { config } from "../config.js";

export function welcomeEmailTemplate(input: { displayName?: string | null; tenantName: string }) {
  const name = input.displayName ?? "there";
  return {
    subject: `Welcome to Listentent, ${name}`,
    html: `<p>Hi ${name},</p><p>Welcome to ${input.tenantName} on Listentent.</p><p>Start here: <a href="${config.quickStartUrl}">${config.quickStartUrl}</a></p>`,
    text: `Hi ${name}, welcome to ${input.tenantName}. Quick start: ${config.quickStartUrl}`
  };
}

export function auditCompleteTemplate(input: { displayName?: string | null; rowsRead: number; rowsInserted: number; rowsErrored: number }) {
  const name = input.displayName ?? "there";
  return {
    subject: "Your audit is complete",
    html: `<p>Hi ${name},</p><p>Your audit has completed.</p><ul><li>Rows read: ${input.rowsRead}</li><li>Rows inserted: ${input.rowsInserted}</li><li>Rows errored: ${input.rowsErrored}</li></ul><p>View details: <a href="${config.appDashboardUrl}">${config.appDashboardUrl}</a></p>`,
    text: `Hi ${name}, audit complete. Rows read=${input.rowsRead}, inserted=${input.rowsInserted}, errored=${input.rowsErrored}. ${config.appDashboardUrl}`
  };
}

export function reengagementTemplate(input: { displayName?: string | null }) {
  const name = input.displayName ?? "there";
  return {
    subject: "We miss you at Listentent",
    html: `<p>Hi ${name},</p><p>It's been a while since your last login. Come back and run your next audit.</p><p><a href="${config.appDashboardUrl}">${config.appDashboardUrl}</a></p>`,
    text: `Hi ${name}, we miss you. Return to your dashboard: ${config.appDashboardUrl}`
  };
}

