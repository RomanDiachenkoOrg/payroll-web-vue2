import AppLayout from '@/components/layout/AppLayout.vue'
import Login from '@/views/Login.vue'

// Route-level code splitting: each section is its own chunk.
const Dashboard = () => import(/* webpackChunkName: "dashboard" */ '@/views/Dashboard.vue')
const EmployeeList = () => import(/* webpackChunkName: "employees" */ '@/views/employees/EmployeeList.vue')
const EmployeeForm = () => import(/* webpackChunkName: "employees" */ '@/views/employees/EmployeeForm.vue')
const EmployeeDetail = () => import(/* webpackChunkName: "employees" */ '@/views/employees/EmployeeDetail.vue')
const MyProfile = () => import(/* webpackChunkName: "employees" */ '@/views/employees/MyProfile.vue')
const TimesheetList = () => import(/* webpackChunkName: "timesheets" */ '@/views/timesheets/TimesheetList.vue')
const TimesheetEdit = () => import(/* webpackChunkName: "timesheets" */ '@/views/timesheets/TimesheetEdit.vue')
const PayRunList = () => import(/* webpackChunkName: "payruns" */ '@/views/payruns/PayRunList.vue')
const PayRunDetail = () => import(/* webpackChunkName: "payruns" */ '@/views/payruns/PayRunDetail.vue')
const PayslipView = () => import(/* webpackChunkName: "payslips" */ '@/views/payslips/PayslipView.vue')
const MyPayslips = () => import(/* webpackChunkName: "payslips" */ '@/views/payslips/MyPayslips.vue')
const DepartmentList = () => import(/* webpackChunkName: "departments" */ '@/views/departments/DepartmentList.vue')
const Reports = () => import(/* webpackChunkName: "reports" */ '@/views/reports/Reports.vue')
const Settings = () => import(/* webpackChunkName: "admin" */ '@/views/admin/Settings.vue')
const UserList = () => import(/* webpackChunkName: "admin" */ '@/views/admin/UserList.vue')
const AuditLog = () => import(/* webpackChunkName: "admin" */ '@/views/admin/AuditLog.vue')
const Forbidden = () => import(/* webpackChunkName: "misc" */ '@/views/Forbidden.vue')
const NotFound = () => import(/* webpackChunkName: "misc" */ '@/views/NotFound.vue')

export default [
  { path: '/login', name: 'login', component: Login, meta: { public: true, title: 'Sign in' } },
  {
    path: '/',
    component: AppLayout,
    children: [
      { path: '', redirect: { name: 'dashboard' } },
      { path: 'dashboard', name: 'dashboard', component: Dashboard, meta: { title: 'Dashboard', permission: 'dashboard.view' } },

      { path: 'employees', name: 'employees', component: EmployeeList, meta: { title: 'Employees', permission: 'employees.view' } },
      { path: 'employees/new', name: 'employee-new', component: EmployeeForm, meta: { title: 'New employee', permission: 'employees.edit' } },
      { path: 'employees/:id', name: 'employee-detail', component: EmployeeDetail, props: true, meta: { title: 'Employee', permission: 'employees.view' } },
      { path: 'employees/:id/edit', name: 'employee-edit', component: EmployeeForm, props: true, meta: { title: 'Edit employee', permission: 'employees.edit' } },
      { path: 'me', name: 'my-profile', component: MyProfile, meta: { title: 'My profile' } },

      { path: 'timesheets', name: 'timesheets', component: TimesheetList, meta: { title: 'Timesheets', permission: 'timesheets.view' } },
      { path: 'timesheets/new', name: 'timesheet-new', component: TimesheetEdit, meta: { title: 'New timesheet', permission: 'timesheets.view' } },
      { path: 'timesheets/:id', name: 'timesheet-edit', component: TimesheetEdit, props: true, meta: { title: 'Timesheet', permission: 'timesheets.view' } },

      { path: 'payruns', name: 'payruns', component: PayRunList, meta: { title: 'Pay runs', permission: 'payruns.view' } },
      { path: 'payruns/:id', name: 'payrun-detail', component: PayRunDetail, props: true, meta: { title: 'Pay run', permission: 'payruns.view' } },
      { path: 'payslips', name: 'my-payslips', component: MyPayslips, meta: { title: 'My payslips', permission: 'payslips.own' } },
      { path: 'payslips/:id', name: 'payslip', component: PayslipView, props: true, meta: { title: 'Payslip', permission: 'payslips.own' } },

      { path: 'departments', name: 'departments', component: DepartmentList, meta: { title: 'Departments', permission: 'departments.view' } },
      { path: 'reports', name: 'reports', component: Reports, meta: { title: 'Reports', permission: 'reports.view' } },

      { path: 'admin/settings', name: 'settings', component: Settings, meta: { title: 'Settings', permission: 'admin.view' } },
      { path: 'admin/users', name: 'users', component: UserList, meta: { title: 'Users', permission: 'admin.view' } },
      { path: 'admin/audit', name: 'audit', component: AuditLog, meta: { title: 'Audit log', permission: 'admin.view' } },

      { path: 'forbidden', name: 'forbidden', component: Forbidden, meta: { title: 'Access denied' } }
    ]
  },
  { path: '*', name: 'not-found', component: NotFound, meta: { public: true, title: 'Not found' } }
]
