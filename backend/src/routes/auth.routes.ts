import type { FastifyInstance } from "fastify";
import type { Config } from "../config.js";
import { authController } from "../controllers/auth.controller.js";
import { requireAuth } from "../middlewares/auth.js";
import type { AuthService } from "../services/auth.service.js";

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
  password: { type: "string", minLength: 10, maxLength: 128 },
};

export function authRoutes(
  app: FastifyInstance,
  service: AuthService,
  config: Config,
) {
  const controller = authController(service, config);

  app.post(
    "/api/auth/register",
    {
      config: { rateLimit: { max: 5, timeWindow: "1 minute" } },
      schema: {
        body: {
          type: "object",
          additionalProperties: false,
          required: ["name", "email", "password"],
          properties: {
            ...credentials,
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
      config: { rateLimit: { max: 10, timeWindow: "1 minute" } },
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
