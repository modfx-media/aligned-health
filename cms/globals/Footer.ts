import type { GlobalConfig } from "payload";
import { authenticated } from "../access";
import { revalidateCMSOnGlobalChange } from "../revalidation";

export const Footer: GlobalConfig = {
  slug: "footer",
  access: {
    read: () => true,
    update: authenticated,
  },
  hooks: {
    afterChange: [revalidateCMSOnGlobalChange],
  },
  fields: [
    {
      name: "blurb",
      type: "textarea",
    },
    {
      name: "explore",
      type: "array",
      fields: [
        { name: "label", type: "text" },
        { name: "href", type: "text" },
      ],
    },
  ],
};
