/** Which page a request without a configurator design or a cart came from. */
export const TOPICS = ["furniture", "ikea", "services", "business"] as const;
export type Topic = (typeof TOPICS)[number];
