import { z } from "zod";

/** What the client wants besides the furniture, as a form sends it. */
export const ServiceBody = z.object({ assembly: z.boolean().optional(), postcode: z.string().max(12).optional() });
