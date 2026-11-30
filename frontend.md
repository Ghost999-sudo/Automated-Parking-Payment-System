# AUTOMATED PARKING MANAGEMENT AND PAYMENT SYSTEM

## Frontend Development Documentation

**Frontend:** React.js + Vite  
**Backend:** Java Spring Boot REST API  
**Database:** MariaDB  
**API Base Path:** `/api/v1`  
**Frontend Development Approach:** Phased implementation  
**Application Type:** Responsive web-based parking management system

---

## 1. PROJECT OVERVIEW

### 1.1 Purpose

The frontend will provide a user-friendly interface for interacting with the Automated Parking Management and Payment System.

It will enable administrators and parking attendants to manage parking operations, register vehicles, manage parking sessions, issue QR tickets, process payments, monitor parking capacity and access operational reports.

Vehicle owners will have access to permitted information and services through their assigned role.

The frontend must communicate with the existing Spring Boot backend through documented REST API endpoints. It must never connect directly to the MariaDB database.

### 1.2 Technology Stack

| Area              | Technology                                                                |
| ----------------- | ------------------------------------------------------------------------- |
| UI framework      | React.js                                                                  |
| Build tool        | Vite                                                                      |
| Language          | JavaScript initially, with TypeScript considered if approved before setup |
| Styling           | Tailwind CSS                                                              |
| Routing           | React Router                                                              |
| API communication | Axios                                                                     |
| Server state      | TanStack Query                                                            |
| Form management   | React Hook Form                                                           |
| Validation        | Zod                                                                       |
| Icons             | Lucide React                                                              |
| Notifications     | Toast notification library                                                |
| Charts            | Recharts                                                                  |
| QR display        | Suitable React QR code library                                            |
| Testing           | Vitest and React Testing Library                                          |

The selected libraries must be compatible with one another and should not be installed redundantly.

### 1.3 Architecture

Use a modular React application with clear separation of responsibilities.

Suggested structure:

frontend/

- public/
- src/
  - app/
    - App.jsx
    - router.jsx
    - providers/
  - assets/
  - components/
    - common/
    - layout/
    - forms/
    - tables/
    - charts/
    - feedback/
  - features/
    - auth/
    - dashboard/
    - users/
    - vehicles/
    - parking-lots/
    - pricing/
    - sessions/
    - tickets/
    - payments/
    - wallet/
    - reports/
  - hooks/
  - lib/
  - services/
  - utils/
  - styles/
  - main.jsx

This is a proposed structure. Adjust it when necessary, but preserve modularity and separation of concerns.

### 1.4 User Roles

The frontend must support the roles already defined by the backend:

- ADMIN: manages system operations, users, parking facilities, pricing, reports and other authorized administrative functions.
- ATTENDANT: performs daily parking operations, including vehicle registration, check-in, ticket handling, checkout and payment processing.
- OWNER: accesses only information and operations explicitly permitted by the backend for their own account.

Role-based navigation is not a substitute for backend authorization. The backend remains the authority for all permissions.

### 1.5 General Application Requirements

- Responsive desktop, tablet and mobile layouts.
- Consistent design system and reusable components.
- Clear navigation and intuitive workflows.
- Secure authentication and session handling.
- Centralized API communication.
- Loading, success, empty and error states.
- Form validation and meaningful error messages.
- Confirmation before sensitive operations.
- Accessible controls and keyboard navigation.
- No hardcoded business data presented as real backend data.
- Currency displayed in KES.
- Dates and times displayed in Africa/Nairobi time.
- Clear distinction between pending, successful and failed payments.
- All business rules must be enforced by the backend.

---

# 2. TEN DEVELOPMENT PHASES

## PHASE 1: FRONTEND ENVIRONMENT AND PROJECT FOUNDATION

### Objective

Create a clean, maintainable React application and establish the technical foundation for all subsequent development.

### Tasks

1. Inspect the existing project directory.
2. Confirm whether the frontend folder already contains a Vite application.
3. Initialize React with Vite if required.
4. Configure the development environment.
5. Install and configure approved dependencies.
6. Configure Tailwind CSS.
7. Configure React Router.
8. Establish Axios and the centralized API client.
9. Configure environment variables.
10. Create the initial modular folder structure.
11. Establish linting and formatting conventions.
12. Confirm that the frontend runs successfully.

### Environment configuration

Create a frontend `.env.example` containing the appropriate API configuration, for example:

VITE_API_BASE_URL=http://localhost:8080/api/v1

Do not commit actual secrets or private credentials.

### Deliverables

- Functional Vite application.
- Organized project structure.
- Configured styling system.
- Centralized API client.
- Environment configuration.
- Working development server.

### Completion criteria

- Frontend starts successfully.
- No dependency or build errors.
- Application can communicate with the backend.
- Folder structure is ready for feature development.

---

## PHASE 2: DESIGN SYSTEM, APPLICATION LAYOUT AND NAVIGATION

### Objective

Create the visual identity and reusable application interface before implementing individual business features.

### Design direction

Develop a premium, modern SaaS parking management dashboard.

The design should communicate:

- Reliability.
- Operational efficiency.
- Security.
- Clarity.
- Professionalism.

Avoid generic dashboard designs, excessive gradients, unnecessary decorative elements and overcrowded interfaces.

### Main layout components

1. Application sidebar.
2. Top navigation bar.
3. Main content area.
4. Breadcrumb navigation.
5. Page headings and descriptions.
6. User profile menu.
7. Notifications area.
8. Reusable page containers.
9. Reusable modal and drawer components.
10. Responsive mobile navigation.

### Design system

Define:

- Primary and secondary colors.
- Background and surface colors.
- Typography scale.
- Font weights.
- Spacing scale.
- Border radius.
- Shadows.
- Button variants.
- Form controls.
- Table styles.
- Status indicators.
- Modal and dropdown styles.
- Responsive breakpoints.

### Approved visual direction

Use the login page as the source of truth: deep forest green, emerald primary actions, white and light-green neutral surfaces, restrained borders, subtle shadows and dark green-black typography. The product identity is exactly “Automated Parking System” and “Parking Management Platform”.

Use green for successful operations, amber for pending or warning states and red for errors or destructive actions. Do not communicate status through color alone.

### Implemented navigation structure

ADMIN:

- Dashboard
- Parking Operations
- Vehicles
- Tickets
- Checkout
- Parking Lots
- Users
- Payments
- Reports

ATTENDANT:

- Dashboard
- Parking Operations
- Vehicles
- Tickets
- Checkout
- Parking Lots (view only)
- Payments
- Reports

OWNER:

- My Dashboard
- Vehicles
- Payments
- My Wallet

The actual navigation reflects backend permissions and available endpoints. Pricing rules, wallets for staff, settings, audit logs, exports, refunds and public registration are intentionally absent.

### Deliverables

- Complete application shell.
- Responsive navigation.
- Design tokens and component styles.
- Reusable UI component library.
- Role-aware navigation.

### Completion criteria

- Layout works on desktop, tablet and mobile.
- Navigation is consistent.
- Reusable components follow one visual language.
- No dead navigation links.

---

## PHASE 3: AUTHENTICATION AND ROLE-BASED ACCESS

### Objective

Implement secure login and role-aware access using the existing backend authentication mechanism.

### Tasks

1. Create the login page.
2. Integrate the backend login endpoint.
3. Implement authentication state management.
4. Handle JWT access tokens according to the backend contract.
5. Implement protected routes.
6. Implement role-based navigation.
7. Handle expired or invalid authentication.
8. Implement logout.
9. Display meaningful authentication errors.
10. Redirect users to their permitted landing page.

### Security requirements

- Never store passwords in frontend storage.
- Never hardcode credentials.
- Never trust frontend role checks as authorization.
- Never expose sensitive token information in logs.
- Follow the actual backend token response and authentication contract.
- Do not invent refresh-token functionality if the backend does not provide it.
- Handle unauthorized and forbidden API responses appropriately.

### Deliverables

- Login interface.
- Authentication service.
- Authentication context or equivalent state solution.
- Protected route mechanism.
- Role-aware navigation.
- Logout functionality.

### Completion criteria

- Valid credentials authenticate successfully.
- Invalid credentials produce clear feedback.
- Protected pages require authentication.
- Users see only their permitted navigation.
- Backend authorization remains effective even when frontend routes are accessed directly.

---

## PHASE 4: DASHBOARD AND PARKING OVERVIEW

### Objective

Build an informative dashboard that provides an immediate overview of parking operations.

### ADMIN dashboard

Display available information supported by the backend, such as:

- Total parking capacity.
- Occupied spaces.
- Available spaces.
- Active parking sessions.
- Total payments.
- Revenue summaries.
- Recent transactions.
- Recent parking activity.
- Operational charts.

### ATTENDANT dashboard

Prioritize:

- Quick vehicle check-in.
- Active parking sessions.
- Available capacity.
- Recent check-ins.
- Pending checkout or payment activity.
- Quick operational actions.

### OWNER dashboard

Display permitted personal information:

- Registered vehicles.
- Active parking sessions.
- Recent parking history.
- Payment history.
- Wallet balance, if supported.

### UI requirements

- KPI cards.
- Clear charts.
- Recent activity tables.
- Date filters where supported.
- Loading skeletons.
- Empty states.
- Error handling.
- Refresh capability.

Do not create fabricated statistics. Use actual backend responses.

### Deliverables

- Role-specific dashboards.
- Data visualization components.
- Summary cards.
- Activity tables.
- API integrations.

### Completion criteria

- Dashboard data is loaded from the backend.
- Each role sees appropriate information.
- Charts display accurate data.
- Loading and error states work correctly.

---

## PHASE 5: VEHICLE AND PARKING LOT MANAGEMENT

### Objective

Provide interfaces for managing vehicles and parking facilities.

### Vehicle management

Features:

- Register a vehicle.
- View vehicle records.
- Search by registration number.
- Filter by vehicle type where supported.
- View vehicle details.
- Update vehicle information.
- Handle ownership associations.
- Display relevant parking history.

### Parking lot management

ADMIN features:

- Create parking facilities.
- View parking facilities.
- Edit facility information.
- Activate or deactivate facilities.
- Display capacity and occupancy.
- View associated parking activity.

### Validation

- Vehicle registration numbers must be validated.
- Required fields must be enforced.
- Duplicate registration errors must be displayed clearly.
- Capacity values must be valid.
- Do not permit frontend actions that contradict backend restrictions.

### Deliverables

- Vehicle management pages.
- Parking lot management pages.
- Reusable search and filtering components.
- Forms and validation.
- Detail views.

### Completion criteria

- Vehicle CRUD operations work through the API.
- Parking lot operations work through the API.
- Validation errors are handled correctly.
- Tables and forms are responsive.

---

## PHASE 6: PARKING OPERATIONS, CHECK-IN AND QR TICKETS

### Objective

Implement the primary parking workflow: vehicle check-in, parking session creation and ticket issuance.

### Check-in workflow

1. Attendant opens Parking Operations.
2. Attendant searches for an existing vehicle or registers a new vehicle.
3. Attendant selects the relevant parking facility.
4. Attendant selects the vehicle type or confirms the existing information.
5. Backend validates parking capacity and applicable pricing.
6. Backend creates the parking session.
7. Backend generates the QR ticket.
8. Frontend displays the ticket.

### QR ticket interface

Display:

- QR code.
- Ticket reference or permitted identifier.
- Vehicle registration number.
- Parking facility.
- Entry time.
- Applicable pricing information, where available.
- Ticket status.

Provide an option to print or download the ticket if supported by the implementation.

### Important rules

- QR tokens are sensitive bearer credentials.
- Do not store plaintext QR tokens unnecessarily.
- Do not invent QR expiration rules; the backend currently has no time-based ticket expiry.
- Use the actual ticket-generation and validation endpoints.
- Do not generate a replacement QR token locally.
- Prevent accidental duplicate check-ins through clear UI feedback.

### Deliverables

- Parking operations page.
- Check-in form.
- Vehicle search and selection.
- QR ticket display.
- Printable ticket layout.
- Active session table.

### Completion criteria

- A vehicle can be checked in successfully.
- A valid QR ticket is displayed.
- Duplicate active sessions are handled correctly.
- Backend validation errors are communicated clearly.

---

## PHASE 7: CHECKOUT, FEE ESTIMATION AND PAYMENT PROCESSING

### Objective

Implement the complete parking checkout and payment workflow.

### Checkout workflow

1. Attendant searches for or scans a valid parking ticket.
2. Frontend retrieves the relevant parking session.
3. Frontend requests the estimated parking fee.
4. Fee breakdown is displayed.
5. Attendant selects the supported payment method.
6. Payment is initiated or recorded.
7. Frontend displays the actual payment status.
8. Once payment requirements are satisfied, the session is completed through the backend workflow.

### Payment methods

- M-Pesa.
- Prepaid wallet.
- Cash/manual payment.

Only display methods that are supported and available for the current user and workflow.

### Fee breakdown

Display relevant backend-calculated information:

- Entry time.
- Checkout or quote time.
- Grace period.
- Billing increment.
- Applicable hourly rate.
- Billable duration or units.
- Total estimated amount.
- Outstanding balance, if supported.

### Payment states

- Initiated.
- Pending.
- Successful.
- Failed.
- Reversed, where supported.

The UI must not treat an initiated or pending payment as successful.

### M-Pesa requirements

- Follow the backend's actual Daraja initiation and callback workflow.
- Clearly communicate that payment is pending while awaiting confirmation.
- Refresh or poll status only according to an appropriate backend-supported mechanism.
- Never mark a transaction successful based only on a frontend response indicating initiation.
- Provide clear failure and retry feedback without creating accidental duplicate payments.

### Deliverables

- Checkout interface.
- Fee estimation display.
- Payment method selection.
- Payment confirmation.
- Payment status display.
- Session completion interface.

### Completion criteria

- Fee estimates match backend calculations.
- Successful payments are reflected accurately.
- Pending payments remain pending until confirmed.
- Failed payments display appropriate feedback.
- Checkout cannot bypass backend payment requirements.

---

## PHASE 8: WALLET AND PAYMENT HISTORY

### Objective

Provide interfaces for prepaid wallet operations and payment record management.

### Wallet features

- View wallet balance.
- View wallet transactions.
- Initiate supported deposits.
- View deposit status.
- View parking deductions.
- View refunds if a refund workflow is later implemented.

### Payment management

ADMIN:

- View payment records.
- Search by payment reference.
- Filter by status, method and date where supported.
- View payment details.

ATTENDANT:

- View relevant payment activity permitted by the backend.

OWNER:

- View personal payments and wallet information.

### Important requirements

- Display monetary values using KES.
- Format amounts consistently to two decimal places.
- Distinguish pending, successful and failed deposits.
- Never show a wallet balance as updated until confirmed by the backend.
- Do not assume refunds are available; the current backend scope does not include a completed refund API.

### Deliverables

- Wallet pages.
- Transaction history.
- Payment history.
- Payment details.
- Search and filtering interfaces.

### Completion criteria

- Wallet information matches backend records.
- Payment history is accurate.
- Transactions are displayed with clear statuses.
- Unauthorized users cannot access other users' financial information.

---

## PHASE 9: REPORTS AND USER MANAGEMENT

### Objective

Provide administrative tools for monitoring system performance and managing authorized users.

### Reports

Where supported by the backend:

- Revenue reports.
- Parking session reports.
- Occupancy reports.
- Payment reports.
- Date-based summaries.
- Daily, weekly and monthly views.

Provide appropriate filtering and data visualization.

CSV and PDF exports are deferred unless export endpoints or a separately approved frontend export implementation are introduced.

### User management

ADMIN:

- View users.
- Register users.
- Update permitted user information.
- Assign supported roles.
- Activate or deactivate accounts.
- View user details.

### Audit and system settings

Only implement interfaces when the corresponding backend functionality exists.

The existing backend documentation identifies system settings management and audit-log reading as limitations. Do not create nonfunctional screens pretending these operations are supported.

### Deliverables

- Reports dashboard.
- Report filters.
- User management pages.
- User forms.
- Permission-aware actions.

### Completion criteria

- Reports display backend-derived information.
- User operations follow backend restrictions.
- Filters work correctly.
- Unsupported features are not presented as working functionality.

---

## PHASE 10: INTEGRATION TESTING, QUALITY ASSURANCE AND REFINEMENT

### Objective

Verify that the frontend and backend work together reliably and that the application is ready for demonstration and further deployment preparation.

### Functional testing

Test the following complete workflows:

1. ADMIN login.
2. ATTENDANT login.
3. OWNER login.
4. Vehicle registration.
5. Parking lot creation and management.
6. Pricing display.
7. Vehicle check-in.
8. QR ticket generation.
9. Parking fee estimation.
10. Cash payment.
11. Wallet payment.
12. M-Pesa payment initiation and status handling.
13. Parking session completion.
14. Dashboard updates.
15. Payment history.
16. Reports.
17. User management.
18. Unauthorized access attempts.

Only test workflows that are implemented and supported by the backend.

### UI/UX quality assurance

- Test desktop, tablet and mobile layouts.
- Check consistent spacing and typography.
- Verify navigation.
- Verify forms and validation.
- Test empty states.
- Test loading states.
- Test API failures.
- Test slow network conditions.
- Test confirmation dialogs.
- Test keyboard navigation.
- Check color contrast.
- Check accessibility labels.
- Remove dead buttons and placeholder links.

### Technical quality assurance

- Resolve browser console errors.
- Resolve build warnings where practical.
- Check API error handling.
- Check route protection.
- Verify role-based navigation.
- Verify no secrets are committed.
- Verify production environment configuration.
- Run automated frontend tests.
- Run a production build.

### Deliverables

- Integrated frontend.
- Functional test report.
- UI/UX quality report.
- Fixed defects.
- Production build.
- Updated frontend documentation.

### Completion criteria

- All implemented workflows pass testing.
- No critical UI or integration defects remain.
- The frontend builds successfully.
- The application is responsive and consistent.
- The frontend matches the documented backend API.

---

# 3. GLOBAL DEVELOPMENT RULES

These rules apply to all ten phases.

1. Work sequentially. Do not start a later phase while the current phase has unresolved critical defects.
2. Inspect the existing project before modifying it.
3. Read the backend API documentation before implementing integrations.
4. Use actual backend DTOs, endpoint paths, request payloads and response structures.
5. Never invent endpoints or API fields.
6. Never connect React directly to MariaDB.
7. Never duplicate backend business logic in the frontend.
8. Keep API calls in service modules rather than directly inside page components.
9. Use reusable components and avoid unnecessary duplication.
10. Use environment variables for configuration.
11. Never commit secrets.
12. Include loading, empty, success and error states.
13. Keep the interface responsive and accessible.
14. Preserve existing working functionality.
15. Do not modify backend code or database schema during frontend implementation unless explicitly approved.
16. Test every major feature before proceeding.
17. Document important technical decisions.
18. Do not claim a feature is complete without demonstrating that it works.

# 4. FINAL PROJECT OUTCOME

The completed frontend should provide:

- A professional administrative dashboard.
- Efficient attendant parking operations.
- Secure role-aware access.
- Vehicle and parking facility management.
- QR-based parking tickets.
- Accurate parking fee estimates.
- Cash, wallet and M-Pesa payment workflows.
- Payment and wallet history.
- Operational reports.
- User management.
- Responsive desktop, tablet and mobile experiences.

The final result should feel like a cohesive, professionally engineered SaaS product rather than a collection of disconnected CRUD pages.

**Development principle: Build the complete workflow first, then refine and optimize the experience.**
