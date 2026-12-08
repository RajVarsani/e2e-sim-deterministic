export type Letter = { id: number; title: string; body: string; recipientId: number; published: boolean; status: string; version: number };
export type Template = { id: number; name: string; title: string; body: string };
export type Recipient = { id: number; name: string; email: string };
