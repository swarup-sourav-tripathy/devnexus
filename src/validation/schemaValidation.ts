// Keep the legacy import path while sharing one schema contract with server actions.
export {
  signInSchema,
  signUpSchema,
  emailSentSchema,
  passwordUpdateSchema as passwordUpdateScema,
} from "./schema.validation";
export type {
  signInSchemaType,
  signUpSchemaType,
  emailSentSchemaType,
  passwordUpdateScemaType,
} from "./schema.validation";
