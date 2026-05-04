import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { z } from "zod";
import { createPrediction, getPredictionsByUserId, getPredictionById } from "./db";
import { classifyOPMDImage } from "./opmd-classifier";

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  predictions: router({
    getById: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ ctx, input }) => {
        const prediction = await getPredictionById(input.id);
        if (!prediction || prediction.userId !== ctx.user.id) {
          throw new Error("Prediction not found or unauthorized");
        }
        return prediction;
      }),
    analyze: protectedProcedure
      .input(
        z.object({
          imageUrl: z.string().url(),
          imageKey: z.string(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        try {
          const result = await classifyOPMDImage(input.imageUrl);
          await createPrediction({
            userId: ctx.user.id,
            imageUrl: input.imageKey,
            imageKey: input.imageKey,
            predictedClass: result.predicted_class,
            confidence: result.confidence.toString(),
            allProbabilities: JSON.stringify(result.all_probabilities),
          });
          return result;
        } catch (error) {
          console.error("[Predictions.analyze] Error:", error);
          throw error;
        }
      }),
    list: protectedProcedure.query(async ({ ctx }) => {
      return await getPredictionsByUserId(ctx.user.id);
    }),
  }),
});

export type AppRouter = typeof appRouter;
