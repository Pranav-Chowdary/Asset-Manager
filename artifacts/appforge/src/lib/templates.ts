export interface Template {
  key: string;
  name: string;
  config: Record<string, unknown>;
}

export const TEMPLATES: Template[] = [
  {
    key: "blog",
    name: "Blog",
    config: {
      name: "My Blog",
      description: "A simple blog with posts and authors.",
      resources: [
        {
          name: "posts",
          label: "Posts",
          fields: [
            { name: "title", label: "Title", type: "text", required: true },
            { name: "author", label: "Author", type: "text" },
            { name: "body", label: "Body", type: "text" },
            { name: "published", label: "Published", type: "boolean" },
            { name: "publishedAt", label: "Published at", type: "date" },
          ],
        },
        {
          name: "authors",
          label: "Authors",
          fields: [
            { name: "name", label: "Name", type: "text", required: true },
            { name: "email", label: "Email", type: "text" },
            { name: "bio", label: "Bio", type: "text" },
          ],
        },
      ],
    },
  },
  {
    key: "crm",
    name: "CRM",
    config: {
      name: "Sales CRM",
      description: "Track leads, accounts and deals.",
      resources: [
        {
          name: "contacts",
          label: "Contacts",
          fields: [
            { name: "name", label: "Name", type: "text", required: true },
            { name: "email", label: "Email", type: "text" },
            { name: "phone", label: "Phone", type: "text" },
            { name: "company", label: "Company", type: "text" },
          ],
        },
        {
          name: "deals",
          label: "Deals",
          fields: [
            { name: "title", label: "Title", type: "text", required: true },
            { name: "amount", label: "Amount (USD)", type: "number" },
            {
              name: "stage",
              label: "Stage",
              type: "select",
              options: ["lead", "qualified", "proposal", "closed-won", "closed-lost"],
            },
            { name: "closeDate", label: "Close date", type: "date" },
          ],
        },
      ],
    },
  },
  {
    key: "tasks",
    name: "Tasks",
    config: {
      name: "Task Tracker",
      description: "Lightweight tasks across your projects.",
      resources: [
        {
          name: "tasks",
          label: "Tasks",
          fields: [
            { name: "title", label: "Title", type: "text", required: true },
            { name: "done", label: "Done", type: "boolean" },
            {
              name: "priority",
              label: "Priority",
              type: "select",
              options: ["low", "medium", "high"],
            },
            { name: "dueDate", label: "Due date", type: "date" },
            { name: "notes", label: "Notes", type: "text" },
          ],
        },
      ],
    },
  },
];
