export const RATE_LIMIT_POLICIES = {
  signup: {
    limit: 5,
    window: "1 h",
  },
  login: {
    limit: 10,
    window: "5 m",
  },
  verifyOtp: {
    limit: 10,
    window: "10 m",
  },
  resendOtp: {
    limit: 3,
    window: "10 m",
  },
  resetPassword: {
    limit: 3,
    window: "15 m",
  },
  updatePassword: {
    limit: 5,
    window: "15 m",
  },
  profileUpdate: {
    limit: 10,
    window: "1 m",
  },
  contentCreate: {
    limit: 5,
    window: "1 m",
  },
  contentManage: {
    limit: 15,
    window: "1 m",
  },
  answerCreate: {
    limit: 10,
    window: "1 m",
  },
  answerManage: {
    limit: 15,
    window: "1 m",
  },
  commentWrite: {
    limit: 20,
    window: "1 m",
  },
  vote: {
    limit: 60,
    window: "1 m",
  },
  like: {
    limit: 60,
    window: "1 m",
  },
  follow: {
    limit: 30,
    window: "1 m",
  },
  bookmark: {
    limit: 30,
    window: "1 m",
  },
  repost: {
    limit: 20,
    window: "1 m",
  },
  search: {
    limit: 30,
    window: "1 m",
  },
  feed: {
    limit: 60,
    window: "1 m",
  },
  read: {
    limit: 120,
    window: "1 m",
  },
  view: {
    limit: 60,
    window: "1 m",
  },
  notificationRead: {
    limit: 60,
    window: "1 m",
  },
  notificationManage: {
    limit: 30,
    window: "1 m",
  },
  chatToken: {
    limit: 10,
    window: "1 m",
  },
  chatConversationCreate: {
    limit: 5,
    window: "1 m",
  },
} as const;

export type RateLimitPolicy =
  keyof typeof RATE_LIMIT_POLICIES;
