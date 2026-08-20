Create a premium SaaS web application called **Template Management Platform**, heavily inspired by the visual language, layout philosophy, spacing, typography, interaction patterns, and overall aesthetic of this Behance reference:

https://www.behance.net/gallery/242890057/Momentum-Branding-UX-UI-Dashboard-Design

IMPORTANT:
Use the Behance project strictly as a visual and UX reference. Recreate the same overall design language and feel, but do not copy proprietary logos, artwork, illustrations, exact text, or branding assets. Create an original product identity for this Template Management Platform.

---

# 1. PRODUCT PURPOSE

This application is an internal SaaS dashboard for managing communication templates.

Users can create, edit, preview, search, filter, and manage:

* Email Templates
* WhatsApp Templates
* SMS Templates

The platform should feel like a sophisticated modern SaaS product rather than a generic admin dashboard.

The primary UX goal is:

**Create → Edit → Preview → Save → Manage templates**

The interface must feel fast, elegant, minimal, highly polished, and visually similar in spirit to the provided Momentum reference.

---

# 2. TECHNOLOGY STACK

Use:

* Next.js 15+ / latest stable Next.js
* TypeScript
* Tailwind CSS
* shadcn/ui
* Lucide React icons
* Framer Motion for animations
* React Hook Form
* Zod
* Monaco Editor for HTML editing
* DOMPurify for safe HTML preview rendering

Use App Router architecture.

Recommended structure:

app/
login/
dashboard/
email-templates/
email-templates/new/
email-templates/[id]/
whatsapp-templates/
whatsapp-templates/new/
whatsapp-templates/[id]/
sms-templates/
sms-templates/new/
sms-templates/[id]/

components/
layout/
navigation/
dashboard/
templates/
email-editor/
mobile-preview/
ui/

lib/
utils/
validations/
mock-data/

---

# 3. DESIGN DIRECTION

The visual design should closely follow the reference's overall visual philosophy:

* Premium modern SaaS
* Clean editorial layout
* Strong typography
* Large whitespace
* Subtle borders
* Soft neutral background
* High contrast typography
* Rounded but not overly playful UI
* Minimal visual noise
* Carefully controlled accent color
* Large cards
* Spacious dashboard sections
* Elegant tables and list views
* Strong hierarchy
* Subtle shadows
* Smooth transitions

Do NOT create a typical Bootstrap-style admin dashboard.

Avoid:

* Excessive gradients
* Excessive colorful cards
* Dense enterprise UI
* Tiny typography
* Excessive rounded elements
* Excessive glassmorphism
* Generic dashboard widgets
* Heavy shadows
* Random decorative illustrations

The UI should feel like a carefully designed modern product from a high-end design studio.

---

# 4. COLOR SYSTEM

Create an elegant neutral color system.

Primary background:

* Warm/off-white or very light neutral

Main surfaces:

* White

Primary text:

* Near-black / charcoal

Secondary text:

* Muted gray

Borders:

* Very subtle light gray

Accent:

* Use one distinctive modern accent color inspired by the reference.

The accent should be used sparingly for:

* Active navigation
* Primary buttons
* Selected states
* Links
* Status indicators
* Important actions

Do not use many unrelated colors.

Support both:

* Light mode
* Dark mode

Dark mode should preserve the same design language instead of simply inverting colors.

---

# 5. TYPOGRAPHY

Use a premium modern sans-serif font.

Prefer:

* Inter
* Geist
* or another modern SaaS-oriented font

Typography hierarchy should be very strong.

Examples:

Page title:
Large, bold, confident.

Section title:
Medium/semibold.

Body:
Comfortable reading size.

Metadata:
Small and muted.

Use generous line-height and spacing.

---

# 6. GLOBAL APPLICATION LAYOUT

Desktop layout:

Left sidebar navigation
+
Top header
+
Main content area.

The sidebar should feel elegant and lightweight.

Sidebar:

* Application logo
* Product name
* Navigation
* Active page indicator
* Small section labels
* User profile at bottom
* Settings/profile area

Navigation:

Dashboard
Email Templates
WhatsApp Templates
SMS Templates

Use elegant Lucide icons.

Example:

Dashboard → LayoutDashboard
Email → Mail
WhatsApp → MessageCircle
SMS → Smartphone

Active navigation should have a subtle animated background/highlight.

---

# 7. TOP HEADER

Top header should be minimal.

Include:

* Breadcrumb
* Page title or contextual information
* Search
* Notification icon
* Theme toggle
* User avatar

Do not make the header visually heavy.

---

# 8. PAGE TRANSITIONS

Animations are VERY IMPORTANT.

Every route transition should have a smooth, premium animation.

Use Framer Motion.

Preferred transition:

* Fade
* Slight vertical movement
* Subtle scale

Example:

Page entering:

opacity: 0 → 1
y: 8 → 0

Page exiting:

opacity: 1 → 0
y: 0 → -4

Duration:

200–350ms

Use easing similar to:

cubic-bezier(0.22, 1, 0.36, 1)

Avoid dramatic animations.

The application should feel fluid rather than animated for the sake of animation.

---

# 9. DASHBOARD PAGE

Route:

/dashboard

Create a sophisticated overview dashboard.

Header:

"Good morning, Admin."

Subtitle:

"Manage and monitor your communication templates from one place."

Top metrics:

Total Templates
Email Templates
WhatsApp Templates
SMS Templates

Each metric should be displayed using elegant cards with:

* Large number
* Small descriptive label
* Small trend indicator
* Minimal icon
* Subtle animation

Below metrics:

## Template Overview

Show a visualization of template distribution:

Email
WhatsApp
SMS

Use a minimal chart.

Below that:

## Recent Templates

Display recent templates in a clean table/list.

Columns:

Name
Channel
Status
Updated
Actions

Status:

Active
Draft
Archived

Add:

View
Edit
Duplicate
Delete

Use subtle hover states.

---

# 10. EMAIL TEMPLATE PAGE

Route:

/email-templates

Page title:

"Email Templates"

Subtitle:

"Create and manage reusable HTML email templates."

Top right:

"+ Create Template"

Toolbar:

Search templates
Filter
Sort
View toggle

Template list should use a premium SaaS table/list design.

Columns:

Template
Subject
Status
Updated
Actions

Example data:

Welcome Email
Password Reset
Invoice Notification
Account Verification
Monthly Report

Channel badge:

EMAIL

Status badge:

Active / Draft / Archived

---

# 11. EMAIL TEMPLATE EDITOR

Route:

/email-templates/new

This is one of the most important pages.

Create a professional email template builder.

Layout:

LEFT:
Template configuration / HTML editor

RIGHT:
Live email preview

Desktop layout approximately:

40% editor
60% preview

Header:

"Create Email Template"

Actions:

Save Draft
Preview
Publish

---

# 12. EMAIL HTML EDITOR

Use Monaco Editor.

The user must be able to write raw HTML.

Example:

<html>
  <body>
    <div>
      <h1>Hello {{name}}</h1>
      <p>Welcome to our platform.</p>
    </div>
  </body>
</html>

Editor requirements:

* Syntax highlighting
* HTML language
* Dark/light theme
* Line numbers
* Code formatting
* Search
* Auto indentation
* Minimap disabled
* Comfortable editor font

Add a small toolbar:

Format
Copy
Reset

---

# 13. EMAIL LIVE PREVIEW

The HTML editor must have a LIVE preview.

Whenever the HTML changes, update the preview automatically.

Render the HTML inside a sandboxed iframe.

The preview should look like an actual email client.

Preview container:

* Browser/email frame
* Device width selector
* Desktop
* Tablet
* Mobile

Email preview should display:

From
To
Subject

Then the actual HTML email.

Example:

From:
[noreply@example.com](mailto:noreply@example.com)

To:
[user@example.com](mailto:user@example.com)

Subject:
Welcome to Example

Below this header, render the HTML content.

IMPORTANT:

The preview must update immediately when the HTML changes.

---

# 14. EMAIL VARIABLE SYSTEM

Support template variables.

Examples:

{{name}}
{{email}}
{{company}}
{{invoice_number}}
{{reset_link}}

Create a "Variables" panel.

Example:

Available Variables

{{name}}
{{email}}
{{company}}

Each variable should have:

Copy button

Clicking the variable inserts it into the editor.

---

# 15. WHATSAPP TEMPLATE PAGE

Route:

/whatsapp-templates

Page title:

"WhatsApp Templates"

Subtitle:

"Create reusable WhatsApp communication templates."

List templates using the same design system.

Template fields:

Name
Category
Message
Status
Updated

Example:

Order Confirmation
Payment Reminder
Delivery Update
OTP Verification

---

# 16. WHATSAPP TEMPLATE EDITOR

Route:

/whatsapp-templates/new

Layout:

LEFT:
Text editor

RIGHT:
Live mobile WhatsApp preview

Editor:

Large textarea / text editor.

Support variables:

{{name}}
{{order_id}}
{{amount}}
{{date}}

Provide:

Character counter
Variable insertion
Clear button

Example message:

Hello {{name}},

Your order {{order_id}} has been confirmed.

Total:
{{amount}}

Thank you.

---

# 17. WHATSAPP MOBILE PREVIEW

Create a realistic smartphone mockup.

The preview should resemble a modern mobile messaging application.

Show:

* Phone frame
* Status bar
* Header
* Contact name
* Avatar
* Chat background
* Message bubble
* Timestamp
* Delivered/read indicator

As the user types in the WhatsApp editor, the mobile preview updates live.

The preview should feel realistic but must NOT copy the exact branding or UI assets of WhatsApp.

Use a generic messaging interface inspired by mobile chat applications.

---

# 18. SMS TEMPLATE PAGE

Route:

/sms-templates

Page title:

"SMS Templates"

Subtitle:

"Create concise SMS communication templates."

List:

Name
Message
Character Count
Segments
Status
Updated

Example:

OTP Verification
Payment Reminder
Transaction Success
Delivery Notification

---

# 19. SMS TEMPLATE EDITOR

Route:

/sms-templates/new

Layout:

LEFT:

SMS editor

RIGHT:

Mobile preview

Editor:

Large text area.

Features:

Character counter

Example:

"Your verification code is {{otp}}. This code expires in {{minutes}} minutes."

Display:

Characters:
64 / 160

Segments:
1

Automatically calculate SMS segments.

---

# 20. SMS MOBILE PREVIEW

Create a realistic generic smartphone SMS interface.

Display:

Contact
Message
Timestamp

Message should update live.

Show character count and SMS segment information below editor.

---

# 21. LOGIN PAGE

Route:

/login

The login page should use the SAME visual identity.

Do not create a generic authentication page.

Use a split composition inspired by premium SaaS landing/login experiences.

Left side:

Brand / visual composition

Right side:

Login form

Form:

Email
Password

Remember me

Forgot password

Sign In

Optional:

Continue with Google

Include subtle animated decorative elements.

The login page should have a sophisticated entrance animation.

---

# 22. RESPONSIVE DESIGN

Desktop:

Full dashboard with sidebar.

Tablet:

Collapsible sidebar.

Mobile:

Sidebar becomes drawer.

Template editor:

Desktop:
Editor + Preview side by side.

Mobile:
Editor and Preview become tabs.

Example:

[ Editor ] [ Preview ]

For email:

Editor tab
Preview tab

For WhatsApp:

Editor tab
Mobile Preview tab

For SMS:

Editor tab
Mobile Preview tab

---

# 23. MICRO INTERACTIONS

Add subtle interactions everywhere.

Buttons:

Hover
Press
Loading

Cards:

Subtle hover movement

Navigation:

Animated active indicator

Tables:

Row hover

Inputs:

Focus animation

Modals:

Fade + scale

Dropdown:

Fade + translate

Toast:

Slide in

Use Framer Motion.

Do not over-animate.

---

# 24. TEMPLATE CRUD UI

Implement realistic frontend interactions.

Create template.

Edit template.

Duplicate template.

Delete template.

Archive template.

Change status.

Search.

Filter.

Sort.

Pagination.

Use mock data initially.

Architecture should make it easy to replace mock data with REST API later.

---

# 25. DELETE CONFIRMATION

When deleting:

Show elegant confirmation modal.

Example:

Delete template?

"This action cannot be undone."

Buttons:

Cancel
Delete Template

Use animation.

---

# 26. SAVE EXPERIENCE

When clicking Save:

Show loading state:

Saving...

Then:

Saved successfully

Use toast notification.

Do not reload the page.

---

# 27. DESIGN SYSTEM

Create reusable components:

Button
Input
Textarea
Badge
Card
Modal
Dropdown
Tooltip
Tabs
Table
Toast
Avatar
Breadcrumb
SearchInput
MobilePreview
TemplateEditor
TemplateList
EmptyState
LoadingState

All components should follow the same design system.

---

# 28. EMPTY STATES

When no templates exist:

Use an elegant empty state.

Example:

"No templates yet"

"Create your first communication template to get started."

Button:

Create Template

Keep it minimal.

---

# 29. LOADING STATES

Use skeleton loading states.

Do not use generic spinners everywhere.

Cards:

Skeleton

Tables:

Skeleton rows

Editor:

Skeleton container

Preview:

Skeleton frame

---

# 30. ACCESSIBILITY

Ensure:

* Keyboard navigation
* Proper labels
* ARIA attributes
* Focus states
* Sufficient contrast
* Screen-reader friendly buttons
* Escape closes modal
* Tab navigation works

---

# 31. PERFORMANCE

The application should feel extremely fast.

Use:

* Next.js App Router
* Dynamic imports for Monaco Editor
* Lazy loading where appropriate
* Avoid unnecessary re-renders
* Debounce live preview updates if needed
* Memoize expensive preview operations

Do not load Monaco Editor on pages that don't need it.

---

# 32. ANIMATION ARCHITECTURE

Create reusable animation variants.

Example:

pageVariants

fadeIn

slideUp

scaleIn

staggerContainer

staggerItem

Use these consistently.

Dashboard cards should appear with staggered animation.

Template list rows should appear with subtle stagger.

Page transitions should happen between routes.

Preview updates should have subtle transitions.

---

# 33. VISUAL QUALITY REQUIREMENT

This is extremely important.

The result should look like a **real production SaaS product**, not an AI-generated admin dashboard.

Pay special attention to:

* 8px spacing system
* Typography hierarchy
* Consistent border radius
* Consistent border colors
* Proper whitespace
* Alignment
* Icon sizing
* Button height
* Input height
* Table density
* Sidebar proportions
* Card proportions
* Preview proportions

Every element should feel intentionally designed.

Avoid randomly generated UI.

---

# 34. OVERALL NAVIGATION

The final application should have exactly these primary menu items:

1. Dashboard
2. Email Templates
3. WhatsApp Templates
4. SMS Templates

Authentication:

5. Login

Do not add unnecessary primary menus.

Optional secondary items:

Profile
Settings
Logout

---

# 35. MOCK DATA

Create realistic mock data.

Email:

* Welcome Email
* Account Verification
* Password Reset
* Invoice Notification
* Monthly Report

WhatsApp:

* Order Confirmation
* Payment Reminder
* Delivery Update
* OTP Verification

SMS:

* OTP Verification
* Payment Reminder
* Transaction Success
* Delivery Notification

---

# 36. FINAL UX

The application should feel like:

"Linear meets a premium modern SaaS dashboard"

but visually based on the design language and aesthetic direction of the provided Momentum Behance reference.

The result must be:

Minimal
Elegant
Premium
Modern
Fast
Responsive
Highly interactive
Animation-rich but subtle
Production-quality

Do NOT create a generic CRUD admin dashboard.

The design should immediately communicate:

**"This is a professional communication template management platform."**

---

# 37. IMPORTANT IMPLEMENTATION RULE

Build the complete frontend with working interactions.

Do not only create static mockups.

The following must actually work in the browser:

* Navigation
* Route transitions
* Search
* Filters
* Tabs
* Template creation
* Template editing
* Template deletion
* Template duplication
* Status changes
* HTML editor
* Live HTML preview
* WhatsApp live preview
* SMS live preview
* Character counting
* SMS segment calculation
* Variable insertion
* Save state
* Toast notifications
* Responsive navigation
* Dark/light mode

Use local mock state/localStorage where backend persistence is not available.

Make the architecture API-ready for a future backend.

The final output should feel like a polished commercial SaaS application rather than a prototype.
