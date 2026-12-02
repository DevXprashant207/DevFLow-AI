import { z } from "zod";

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email("Enter a valid email address")
  .max(254);

export const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(128, "Password must be at most 128 characters")
  .regex(/[A-Za-z]/, "Password must include a letter")
  .regex(/[0-9]/, "Password must include a number");

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  email: emailSchema,
  password: passwordSchema,
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required").max(128),
});

export const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(2)
  .max(60)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and hyphens");

export const createOrganizationSchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: slugSchema.optional(),
});

export const createProjectSchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: slugSchema.optional(),
  description: z.string().trim().max(2000).optional(),
});

export const updateProjectSchema = z
  .object({
    name: z.string().trim().min(2).max(120).optional(),
    description: z.string().trim().max(2000).nullable().optional(),
    status: z.enum(["ACTIVE", "ARCHIVED"]).optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one field is required",
  });

export const initWorkflowSchema = z.object({
  scope: z.enum(["backend", "frontend", "fullstack"]).default("fullstack"),
});

export const approvalDecisionSchema = z.object({
  decision: z.enum(["APPROVED", "CHANGES_REQUESTED"]),
  comment: z.string().trim().max(2000).optional(),
});

export const documentUploadSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "A document name is required")
    .max(160, "Document name is too long"),
  content: z
    .string()
    .trim()
    .min(40, "The PRD needs at least 40 characters")
    .max(200_000, "The PRD is too large for this phase"),
  mimeType: z
    .enum(["text/markdown", "text/plain"])
    .default("text/markdown"),
});

export const extractionSchema = z.object({
  documentId: z.string().trim().min(1, "Select a source document"),
});

export const updateRequirementSchema = z
  .object({
    title: z.string().trim().min(3).max(160).optional(),
    description: z.string().trim().min(10).max(4000).optional(),
    priority: z.enum(["MUST", "SHOULD", "COULD"]).optional(),
    acceptanceCriteria: z
      .array(z.string().trim().min(3).max(1000))
      .min(1, "Add at least one acceptance criterion")
      .max(12)
      .optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one field is required",
  });

export const requirementDecisionSchema = z.object({
  decision: z.enum(["APPROVED", "REJECTED"]),
  comment: z.string().trim().max(2000).optional(),
});

export const prdReviewSchema = z.object({
  note: z.string().trim().max(4000).optional(),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type CreateOrganizationInput = z.infer<typeof createOrganizationSchema>;
export type CreateProjectInput = z.infer<typeof createProjectSchema>;
export type UpdateProjectInput = z.infer<typeof updateProjectSchema>;
export type InitWorkflowInput = z.infer<typeof initWorkflowSchema>;
export type DocumentUploadInput = z.infer<typeof documentUploadSchema>;
export type ExtractionInput = z.infer<typeof extractionSchema>;
export type UpdateRequirementInput = z.infer<typeof updateRequirementSchema>;
export type RequirementDecisionInput = z.infer<typeof requirementDecisionSchema>;
export type PrdReviewInput = z.infer<typeof prdReviewSchema>;
