export type EmailMessage = {
  to: string;
  from: string;
  subject: string;
  html: string;
  text?: string;
};

export type EmailProvider = {
  send: (message: EmailMessage) => Promise<{ id: string }>;
};

export function createMockSendGridProvider(): EmailProvider {
  return {
    async send(message) {
      console.log("Mock email send", {
        to: message.to,
        subject: message.subject
      });
      return { id: `mock-${Date.now()}` };
    }
  };
}

