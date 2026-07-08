# Requirements Document

## Introduction

ComplianceGuard is a SaaS application for tracking business compliance records (licenses, NOCs, bills, contracts). The app currently has a complete UI with CSV upload, AI analysis, renewal workflow, and alert channels — but several features are non-functional: alert delivery (WhatsApp, Email, SMS, Push) runs in simulation mode only, the Anthropic AI API calls are missing required authentication headers, and PDF export shows a "coming soon" placeholder. This document specifies the requirements to make all these features fully functional.

## Glossary

- **ComplianceGuard**: The compliance tracking SaaS application
- **Alert**: A notification sent to a contact about an upcoming or overdue compliance record
- **WhatsApp Alert**: A message sent via the Twilio WhatsApp Business API to a phone number
- **Email Alert**: A message sent via SendGrid API or SMTP to an email address
- **SMS Alert**: A text message sent via the Twilio SMS API to a phone number
- **Push Notification**: A browser-native notification delivered via the Web Notifications API
- **AI Analysis**: Compliance risk analysis powered by the Anthropic Claude API
- **Anthropic API**: The REST API at `https://api.anthropic.com/v1/messages` used for AI analysis
- **Twilio**: Third-party API service used for WhatsApp and SMS delivery
- **SendGrid**: Third-party API service used for email delivery
- **SMTP**: Simple Mail Transfer Protocol, an alternative email delivery method
- **PDF Export**: A downloadable PDF report of compliance records
- **Simulation Mode**: The current non-functional state where alerts are logged locally but not actually delivered
- **Config**: The user-saved settings object containing API credentials and channel toggles
- **Record**: A single compliance item (license, bill, contract) tracked in the system
- **Alert Log**: The in-app history of sent alerts
- **CSV Write-back**: Exporting the current records back to a downloadable CSV file

---

## Requirements

### Requirement 1

**User Story:** As a compliance manager, I want WhatsApp alerts to be actually delivered to contacts, so that responsible parties receive timely notifications about expiring records.

#### Acceptance Criteria

1. WHEN a user confirms sending a WhatsApp alert and the Twilio credentials (Account SID, Auth Token, From Number) are configured in Settings, THE ComplianceGuard system SHALL make a POST request to the Twilio WhatsApp API endpoint with the AI-generated message and the record's phone number.
2. WHEN the Twilio API returns a successful response, THE ComplianceGuard system SHALL mark the WhatsApp channel as sent in the record's `alertsSent` array and log the delivery in the Alert Log.
3. IF the Twilio API returns an error or the credentials are missing, THEN THE ComplianceGuard system SHALL display an error toast with the failure reason and SHALL NOT mark the channel as sent.
4. WHEN a user has not configured Twilio credentials, THE ComplianceGuard system SHALL display a warning in the Alert Modal indicating that WhatsApp delivery requires Twilio configuration in Settings.

---

### Requirement 2

**User Story:** As a compliance manager, I want email alerts to be actually delivered to contacts, so that responsible parties receive detailed compliance notifications by email.

#### Acceptance Criteria

1. WHEN a user confirms sending an email alert and a SendGrid API key is configured, THE ComplianceGuard system SHALL make a POST request to the SendGrid v3 Mail Send API with the AI-generated subject and body.
2. WHEN a user confirms sending an email alert and SMTP credentials are configured (host, port, user, password) but no SendGrid key is present, THE ComplianceGuard system SHALL attempt email delivery via the configured SMTP relay endpoint.
3. WHEN the email API returns a successful response, THE ComplianceGuard system SHALL mark the email channel as sent in the record's `alertsSent` array and log the delivery in the Alert Log.
4. IF the email API returns an error or no email credentials are configured, THEN THE ComplianceGuard system SHALL display an error toast with the failure reason and SHALL NOT mark the channel as sent.
5. WHEN a record has no email address and no admin email is configured, THE ComplianceGuard system SHALL disable the email channel toggle in the Alert Modal and display a tooltip explaining the missing contact.

---

### Requirement 3

**User Story:** As a compliance manager, I want SMS alerts to be actually delivered to contacts, so that responsible parties receive a fallback text message notification.

#### Acceptance Criteria

1. WHEN a user confirms sending an SMS alert and the Twilio credentials are configured, THE ComplianceGuard system SHALL make a POST request to the Twilio SMS API with the alert message and the record's phone number.
2. WHEN the Twilio SMS API returns a successful response, THE ComplianceGuard system SHALL mark the SMS channel as sent in the record's `alertsSent` array and log the delivery in the Alert Log.
3. IF the Twilio SMS API returns an error or credentials are missing, THEN THE ComplianceGuard system SHALL display an error toast with the failure reason and SHALL NOT mark the channel as sent.

---

### Requirement 4

**User Story:** As a compliance manager, I want browser push notifications to be delivered when I send a push alert, so that I receive an immediate in-browser notification.

#### Acceptance Criteria

1. WHEN a user confirms sending a push alert and the browser supports the Web Notifications API, THE ComplianceGuard system SHALL request notification permission if not already granted.
2. WHEN notification permission is granted, THE ComplianceGuard system SHALL display a browser push notification with the record name, expiry date, and days remaining.
3. IF notification permission is denied, THEN THE ComplianceGuard system SHALL display an error toast informing the user that push notifications are blocked and SHALL NOT mark the push channel as sent.
4. WHILE the browser does not support the Web Notifications API, THE ComplianceGuard system SHALL disable the push channel toggle in the Alert Modal and display a tooltip indicating lack of browser support.

---

### Requirement 5

**User Story:** As a compliance manager, I want AI analysis to work correctly with the Anthropic API, so that I receive accurate risk assessments and alert message drafts.

#### Acceptance Criteria

1. WHEN the ComplianceGuard system makes a request to the Anthropic API, THE system SHALL include the `x-api-key` header with the configured Anthropic API key and the `anthropic-version` header set to `2023-06-01`.
2. WHEN no Anthropic API key is configured in Settings, THE ComplianceGuard system SHALL use the built-in fallback analysis logic and display a notice that AI analysis is running in offline mode.
3. WHEN the Anthropic API returns a valid JSON response, THE ComplianceGuard system SHALL parse and display the risk level, summary, action, and message drafts in the UI.
4. IF the Anthropic API returns an error response, THEN THE ComplianceGuard system SHALL fall back to the local analysis logic and display a warning toast indicating the AI service is unavailable.

---

### Requirement 6

**User Story:** As a compliance manager, I want to export a PDF report of my compliance records, so that I can share a formatted summary with stakeholders.

#### Acceptance Criteria

1. WHEN a user clicks the PDF export button in the Reports page, THE ComplianceGuard system SHALL generate a PDF document containing the filtered compliance records with their name, category, expiry date, status, cost, and risk level.
2. WHEN the PDF is generated, THE ComplianceGuard system SHALL trigger a browser download of the PDF file with a filename containing the organisation name and current date.
3. WHEN no records match the current filter, THE ComplianceGuard system SHALL display a toast informing the user that there are no records to export.
4. THE ComplianceGuard system SHALL generate the PDF using a client-side library (such as jsPDF) without requiring a server-side call.

---

### Requirement 7

**User Story:** As a compliance manager, I want to configure my Anthropic API key in Settings, so that AI analysis features work with my own API credentials.

#### Acceptance Criteria

1. THE ComplianceGuard Settings page SHALL include an input field for the Anthropic API key, stored locally in the browser alongside other credentials.
2. WHEN a user saves the Settings with an Anthropic API key, THE ComplianceGuard system SHALL use that key for all subsequent Anthropic API requests.
3. WHEN the Anthropic API key field is non-empty, THE ComplianceGuard system SHALL display the key as a masked password input with a toggle to reveal it.
