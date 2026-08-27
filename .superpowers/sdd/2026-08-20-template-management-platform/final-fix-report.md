STATUS: DONE
COMMITS: b1c9e30
FIXES_APPLIED: C1, M1, M2+M3
TSC: CLEAN
NOTES:
- C1: iframe sandbox changed from "allow-same-origin" to "" in EmailPreview.tsx
- M1: Removed view/onViewChange props from TemplateToolbarProps interface, destructure, and toggle button block. Removed LayoutGrid, List, cn imports. Removed view/setView state and props from email-templates, whatsapp-templates, sms-templates pages.
- M2+M3: Replaced inline emailSchema with formSchema using emailTemplateSchema.pick(). zodResolver updated to use formSchema. Added html.trim() guard in saveTemplate before form submission.
