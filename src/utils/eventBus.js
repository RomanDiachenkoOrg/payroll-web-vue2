import Vue from 'vue'

// Global event bus for loosely coupled notifications between components.
// Events: 'session-expired', 'employee-saved', 'timesheet-changed', 'payrun-changed'
const EventBus = new Vue()

export default EventBus
