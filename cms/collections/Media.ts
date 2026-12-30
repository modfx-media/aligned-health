import type { CollectionConfig } from "payload";
import { authenticated } from "../access";
import { revalidateCMSOnChange, revalidateCMSOnDelete } from "../revalidation";

export const Media: CollectionConfig = {
  slug: "media",
  admin: {
    enableRichTextRelationship: true,
  },
  access: {
    create: authenticated,
    delete: authenticated,
    read: () => true,
    update: authenticated,
  },
  fields: [
    {
      name: "alt",
      type: "text",
    },
  ],
  upload: true,
  hooks: {
    afterChange: [revalidateCMSOnChange],
    afterDelete: [revalidateCMSOnDelete],
  },
};
