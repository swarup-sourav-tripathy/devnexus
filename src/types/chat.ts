export interface ChatTokenResponse {
  apiKey: string;
  userId: string;
  token: string;
}

export interface DirectConversation {
  id: string;
  cid: string;
  type: "messaging";
}
