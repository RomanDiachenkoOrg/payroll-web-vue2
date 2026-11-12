# Acme Payroll (Vue 2)

Payroll & HR admin single-page application for a small company: employees, weekly
timesheets, monthly pay runs, payslips, departments, reports and admin settings.

The front end is a classic Vue 2 SPA (Options API, Vuex, mixins, an event bus, Element UI).
A small [json-server](https://github.com/typicode/json-server) based mock API with seed data
runs next to the dev server, so no database or backend setup is needed.

## Tech stack

| Area      | Library                                     |
|-----------|---------------------------------------------|
| Framework | Vue 2.7 (Options API)                       |
| State     | Vuex 3 (namespaced modules)                 |
| Routing   | vue-router 3 (history mode, role guards)    |
| UI        | Element UI 2.15                             |
| HTTP      | axios (interceptors for auth / 401)         |
| Build     | Vue CLI 5 (webpack 5), Babel                |
| Mock API  | json-server 0.17 + small auth middleware    |
| Tests     | Jest 27 + @vue/test-utils 1 + vue2-jest     |

## Prerequisites

- Node.js 16 or newer (tested with Node 18, 20 and 24)
- npm 8 or newer

## Getting started

```bash
npm install
npm run serve
```

`npm run serve` starts both processes:

- web app: http://localhost:8080
- mock API: http://localhost:3000/api (proxied by the dev server under `/api`)

On first start the API copies `server/db.seed.json` to `server/db.json` (git-ignored); all
changes you make in the app are written there. To go back to the original data:

```bash
npm run db:reset
```

Production build: `npm run build` (output in `dist/`). The app expects the API under `/api`
on the same origin; set `VUE_APP_API_URL` at build time to point elsewhere.

### Node 17+ and OpenSSL errors

Vue CLI 5 uses webpack 5 and runs fine on current Node versions. If you are on an older
checkout that still used Vue CLI 4 / webpack 4, or you get `error:0308010C:digital envelope
routines::unsupported` (`ERR_OSSL_EVP_UNSUPPORTED`), use the legacy OpenSSL provider:

```bash
npm run serve:legacy-ssl   # or: npm run build:legacy-ssl
```

These scripts simply set `NODE_OPTIONS=--openssl-legacy-provider` via `cross-env`.

## Demo accounts

Password for all accounts: `Passw0rd!`

| Email                | Role     | Can do                                                         |
|----------------------|----------|----------------------------------------------------------------|
| `admin@acme.test`    | Admin    | Everything                                                     |
| `manager@acme.test`  | Manager  | Engineering manager: approve/reject team timesheets, reports   |
| `employee@acme.test` | Employee | Own profile, own payslips, submit own timesheets               |

## Screens and routes

| Route                   | Screen                                                    | Roles            |
|-------------------------|-----------------------------------------------------------|------------------|
| `/login`                | Sign in                                                   | public           |
| `/dashboard`            | Headcount, last payroll, pending timesheets, next pay day | all              |
| `/employees`            | Employee list: search, filters, sorting, paging           | Admin, Manager   |
| `/employees/new`        | Create employee                                           | Admin            |
| `/employees/:id`        | Profile, salary history (add raise), payslips             | Admin, Manager   |
| `/employees/:id/edit`   | Edit employee                                             | Admin            |
| `/me`                   | My profile                                                | all              |
| `/timesheets`           | Timesheets by status, approve / reject                    | all              |
| `/timesheets/new`, `/timesheets/:id` | Weekly timesheet editor, submit              | all              |
| `/payruns`              | Pay runs, create for a month                              | Admin            |
| `/payruns/:id`          | Calculate, review lines, approve, mark paid, CSV          | Admin            |
| `/payslips`             | My payslips                                               | all              |
| `/payslips/:id`         | Payslip breakdown, print view, CSV                        | owner, Admin     |
| `/departments`          | Departments CRUD                                          | Admin (Manager read-only) |
| `/reports`              | Payroll cost by department for a period, CSV              | Admin, Manager   |
| `/admin/settings`       | Tax brackets and rates                                    | Admin            |
| `/admin/users`          | Users and roles                                           | Admin            |
| `/admin/audit`          | Audit log with filters                                    | Admin            |

## Payroll rules

- Salaried: monthly gross = annual salary / 12
- Hourly: rate x regular hours + rate x 1.5 x overtime hours (overtime = hours over 40 in a week,
  approved timesheets whose week starts inside the pay period)
- Income tax on monthly gross: 0 - 1,000: 0%, 1,000 - 4,000: 15%, above 4,000: 25%
  (editable in Settings)
- Social contribution 5%, pension 3% when the employee opted in, plus fixed deductions
- Net = gross - tax - social - pension - other, rounded half-up to cents (USD)

Pay run lifecycle: Draft -> Calculated -> Approved -> Paid. Paid runs are locked (the API
refuses changes).

## Project structure

```
server/
  index.js            mock API (json-server, login, audit trail, business guards)
  db.seed.json        seed data
scripts/
  generate-seed.js    regenerates db.seed.json
src/
  api/                axios instance + resource helpers
  components/         layout, shared widgets and dialogs
  filters/            global filters (money, date, ...)
  mixins/             role, pagination, departments, notifications
  router/             routes and navigation guards
  store/              Vuex root + modules (auth, departments, settings, payRuns, timesheets)
  utils/              payroll calculation, dates, csv, validators, event bus
  views/              pages grouped by feature
tests/unit/           Jest specs
```

## Tests

```bash
npm test
```

Unit tests cover the payroll calculation, validators, CSV/date helpers, the auth store module
and a couple of components. CI runs the tests and a production build on every push
(`.github/workflows/ci.yml`).
