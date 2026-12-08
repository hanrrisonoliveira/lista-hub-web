import type { FastifyInstance } from "fastify";
import type { Config } from "../config.mjs";
import { authController } from "../controllers/auth.controller.mjs";
import { requireAuth } from "../middlewares/auth.mjs";
import { passwordLength, type AuthService } from "../services/auth.service.mjs";
import type { PasswordRecoveryService } from "../services/password-recovery.service.mjs";

const userResponse = {
  type: "object",
  additionalProperties: false,
  required: ["user"],
  properties: {
    user: {
      type: "object",
      additionalProperties: false,
      required: ["id", "name", "email", "createdAt"],
      properties: {
        id: { type: "string" },
        name: { type: "string" },
        email: { type: "string" },
        createdAt: { type: "string" },
      },
    },
  },
};
const credentials = {
  email: { type: "string", format: "email", maxLength: 254 },
  password: { type: "string", minLength: 1, maxLength: 128 },
};
const newPassword = { type: "string", minLength: passwordLength.min, maxLength: passwordLength.max };

export function authRoutes(
  app: FastifyInstance,
  service: AuthService,
  config: Config,
  recovery: PasswordRecoveryService,
  afterRecoveryRequest?: () => void,
) {
  const controller = authController(service, config, recovery, afterRecoveryRequest);

  app.post<{ Body: { currentPassword: string; password: string } }>("/api/auth/change-password", {
    preHandler: requireAuth(service),
    config: { rateLimit: { max: 5, timeWindow: "1 minute", groupId: "change-password" } },
    schema: {
      body: {
        type: "object", additionalProperties: false, required: ["currentPassword", "password"],
        properties: { currentPassword: credentials.password, password: newPassword },
      },
      response: { 200: userResponse },
    },
  }, controller.changePassword);

  app.post<{ Body: { email: string } }>("/api/auth/forgot-password", {
    config: { rateLimit: { max: 5, timeWindow: "1 minute", groupId: "forgot-password" } },
    schema: {
      body: { type: "object", additionalProperties: false, required: ["email"], properties: { email: credentials.email } },
      response: {
        202: { type: "object", required: ["message"], properties: { message: { type: "string" } } },
      },
    },
  }, controller.forgotPassword);
  app.post<{ Body: { token: string; password: string } }>("/api/auth/reset-password", {
    config: { rateLimit: { max: 10, timeWindow: "1 minute", groupId: "reset-password" } },
    schema: {
      body: {
        type: "object", additionalProperties: false, required: ["token", "password"],
        properties: { token: { type: "string", minLength: 43, maxLength: 43, pattern: "^[A-Za-z0-9_-]{43}$" }, password: newPassword },
      },
      response: { 204: { type: "null" } },
    },
  }, controller.resetPassword);

  app.post(
    "/api/auth/register",
    {
      config: { rateLimit: { max: 5, timeWindow: "1 minute", groupId: "register" } },
      schema: {
        body: {
          type: "object",
          additionalProperties: false,
          required: ["name", "email", "password"],
          properties: {
            ...credentials,
            password: newPassword,
            name: { type: "string", minLength: 1, maxLength: 80 },
          },
        },
        response: { 201: userResponse },
      },
    },
    controller.register,
  );
  app.post(
    "/api/auth/login",
    {
      config: { rateLimit: { max: 10, timeWindow: "1 minute", groupId: "login" } },
      schema: {
        body: {
          type: "object",
          additionalProperties: false,
          required: ["email", "password"],
          properties: credentials,
        },
        response: { 200: userResponse },
      },
    },
    controller.login,
  );
  app.get(
    "/api/auth/me",
    {
      preHandler: requireAuth(service),
      schema: { response: { 200: userResponse } },
    },
    controller.me,
  );
  app.post("/api/auth/logout", controller.logout);
}
