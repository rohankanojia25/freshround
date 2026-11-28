/**
 * Phase 2: Meta WhatsApp Cloud API integration stub.
 * Not active in Phase 1 MVP.
 */

export interface WhatsAppMatchDigestPayload {
  toPhoneE164: string;
  recipientName: string;
  matchCount: number;
  topCompanyName: string;
  reviewUrl: string;
}

export interface WhatsAppWebhookEvent {
  entryId: string;
  fromPhone: string;
  text: string;
  timestamp: string;
}

export interface WhatsAppService {
  sendDigestTemplate(
    payload: WhatsAppMatchDigestPayload
  ): Promise<{ messageId: string; status: "stub" }>;
  handleWebhookEvent(
    event: WhatsAppWebhookEvent
  ): Promise<{ handled: boolean }>;
}

export const whatsappService: WhatsAppService = {
  async sendDigestTemplate() {
    throw new Error("WhatsApp digest is scheduled for Phase 2.");
  },
  async handleWebhookEvent() {
    return { handled: false };
  },
};
