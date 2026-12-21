# Amrit Jal — WhatsApp Center Module

## Folder Structure
Place the files inside `src/features/whatsapp/`:

```text
src/features/whatsapp/
├── pages/
│   └── WhatsAppCenterPage.jsx
├── components/
│   ├── CustomerMessageRow.jsx
│   └── TemplatePreviewCard.jsx
├── services/
│   └── whatsappService.js
└── utils/
    └── whatsappTemplates.js
```

## Router Setup (`src/app/router.jsx`)
Import `WhatsAppCenterPage` and connect it to your WhatsApp route (e.g. `/whatsapp` or `/whatsapp-center`):

```jsx
import WhatsAppCenterPage from "../features/whatsapp/pages/WhatsAppCenterPage";

<Route path="/whatsapp" element={<WhatsAppCenterPage />} />
```
